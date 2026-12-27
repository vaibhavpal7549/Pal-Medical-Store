"use client";

import { useEffect, useRef, useState, useCallback, type ChangeEvent, type FormEvent } from "react";
import {
  Camera,
  X,
  Volume2,
  VolumeX,
  Upload,
  CheckCircle2,
  Loader2,
  RefreshCw,
  AlertTriangle,
  ScanLine,
} from "lucide-react";
import { MEDICINE_CATEGORIES, DOSAGE_FORMS } from "@/lib/constants";
import { parseMedicineOcrText, type ScannedMedicineDraft } from "@/lib/medicineParser";

interface CameraScannerModalProps {
  open: boolean;
  onClose: () => void;
  onMedicineAdded: () => void;
}

interface SessionItem {
  id: string;
  name: string;
  strength: string;
  mrp: number | null;
  engine: "vision_ai" | "client_ocr";
  action: "added" | "updated";
  time: string;
}

const MIN_BLUR_VARIANCE = 55; // Below this threshold, image is too blurry to safely update DB
const MIN_OCR_CONFIDENCE_FOR_AUTO = 72;

function measureImageSharpness(dataUrl: string): Promise<number> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => {
      try {
        const targetW = 320;
        const scale = Math.min(1, targetW / (img.width || targetW));
        const w = Math.max(32, Math.round((img.width || targetW) * scale));
        const h = Math.max(32, Math.round((img.height || targetW) * scale));
        const off = document.createElement("canvas");
        off.width = w;
        off.height = h;
        const ctx = off.getContext("2d");
        if (!ctx) return resolve(999);
        ctx.drawImage(img, 0, 0, w, h);
        const { data } = ctx.getImageData(0, 0, w, h);

        // Convert to grayscale and compute discrete Laplacian variance
        const gray = new Float32Array(w * h);
        for (let i = 0; i < w * h; i++) {
          const p = i * 4;
          gray[i] = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
        }
        let sum = 0;
        let sumSq = 0;
        let count = 0;
        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const idx = y * w + x;
            const lap =
              gray[idx - w] +
              gray[idx - 1] +
              gray[idx + 1] +
              gray[idx + w] -
              4 * gray[idx];
            sum += lap;
            sumSq += lap * lap;
            count++;
          }
        }
        if (count === 0) return resolve(999);
        const mean = sum / count;
        resolve(sumSq / count - mean * mean);
      } catch {
        resolve(999);
      }
    };
    img.onerror = () => resolve(999);
    img.src = dataUrl;
  });
}

function playScannerBeep() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(1046.5, ctx.currentTime); // crisp C6 tone
    osc.frequency.setValueAtTime(1318.5, ctx.currentTime + 0.15); // E6 chime
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.85, ctx.currentTime + 0.02);
    gain.gain.setValueAtTime(0.85, ctx.currentTime + 0.78);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.0);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 1.02);
    setTimeout(() => {
      void ctx.close();
    }, 1200);
  } catch {
    // Ignore audio errors on restricted devices
  }
}

export default function CameraScannerModal({
  open,
  onClose,
  onMedicineAdded,
}: CameraScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");

  const [autoAdd, setAutoAdd] = useState(true);
  const [autoPublish, setAutoPublish] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const [processing, setProcessing] = useState(false);
  const [progressText, setProgressText] = useState("");
  const [frozenFrameUrl, setFrozenFrameUrl] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "ok" | "err" | "warn"; text: string } | null>(
    null
  );
  const [draft, setDraft] = useState<ScannedMedicineDraft | null>(null);
  const [draftEngine, setDraftEngine] = useState<"vision_ai" | "client_ocr">("client_ocr");
  const [savingDraft, setSavingDraft] = useState(false);
  const [sessionItems, setSessionItems] = useState<SessionItem[]>([]);

  const stopCameraTracks = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const stopCamera = useCallback(() => {
    stopCameraTracks();
    setCameraReady(false);
  }, [stopCameraTracks]);

  const handleClose = useCallback(() => {
    stopCamera();
    setDraft(null);
    setFrozenFrameUrl(null);
    setToast(null);
    setProcessing(false);
    setProgressText("");
    onClose();
  }, [stopCamera, onClose]);

  const resumeLiveCamera = useCallback(() => {
    setFrozenFrameUrl(null);
    if (videoRef.current && streamRef.current) {
      void videoRef.current.play().catch(() => {});
    }
  }, []);

  const startCamera = useCallback(
    async (mode: "environment" | "user") => {
      stopCamera();
      setCameraError("");
      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        setCameraError(
          "Camera API is unavailable on this browser. Use Upload Strip Photo below."
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setCameraReady(true);
        }
      } catch {
        setCameraError(
          "Camera permission denied or no camera detected. You can allow camera access or use Upload Strip Photo."
        );
      }
    },
    [stopCamera]
  );

  useEffect(() => {
    if (!open) {
      stopCameraTracks();
      return;
    }

    const t = setTimeout(() => {
      void startCamera(facingMode);
    }, 50);

    return () => {
      clearTimeout(t);
      stopCameraTracks();
    };
  }, [open, facingMode, startCamera, stopCameraTracks]);

  const saveMedicineRecord = useCallback(
    async (
      data: ScannedMedicineDraft,
      engine: "vision_ai" | "client_ocr",
      scanConfidence: number | null
    ) => {
      const payload = {
        upsertByName: true,
        scanEngine: engine,
        scanConfidence,
        medicineName: data.medicineName.trim(),
        brandName: data.brandName.trim(),
        genericName: data.genericName.trim(),
        manufacturer: data.manufacturer.trim(),
        category: MEDICINE_CATEGORIES.includes(
          data.category as (typeof MEDICINE_CATEGORIES)[number]
        )
          ? data.category
          : "Other",
        composition: data.composition.trim(),
        strength: data.strength.trim(),
        dosageForm: DOSAGE_FORMS.includes(
          data.dosageForm as (typeof DOSAGE_FORMS)[number]
        )
          ? data.dosageForm
          : "Tablet",
        mrp: data.mrp,
        mrpVerified: false, // OCR-read MRP should always be double-checked by store owner
        availability: data.availability || "Available",
        isPublished: autoPublish,
        notes:
          engine === "vision_ai"
            ? "Updated/added via Vision AI camera scanner — please verify batch/MRP."
            : "Updated/added via OCR camera scanner — please verify details & MRP.",
      };

      const res = await fetch("/api/admin/medicines", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (res.status === 409 && json.existingProtected) {
        setToast({
          type: "warn",
          text:
            json.error ||
            "Scan was too blurry to overwrite the existing medicine. Existing data kept safe!",
        });
        return;
      }
      if (!res.ok) {
        throw new Error(json.error || "Failed to save scanned medicine.");
      }

      const wasUpdated = Boolean(json.updated);
      const mrpKeptExisting = Boolean(json.mrpKeptExisting);

      if (soundEnabled) playScannerBeep();

      setSessionItems((prev) => [
        {
          id: String(json.id || Date.now()),
          name: payload.medicineName,
          strength: payload.strength,
          mrp: payload.mrp,
          engine,
          action: wasUpdated ? "updated" : "added",
          time: new Date().toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          }),
        },
        ...prev,
      ]);

      setToast({
        type: "ok",
        text: `${wasUpdated ? "Updated (existing)" : "Added"}: ${payload.medicineName}${
          payload.strength ? ` (${payload.strength})` : ""
        }${
          mrpKeptExisting
            ? " · Previous MRP kept (blurry price skipped)"
            : payload.mrp !== null
            ? ` · ₹${payload.mrp.toFixed(2)}`
            : ""
        } — Ready to scan next!`,
      });
      onMedicineAdded();
    },
    [autoPublish, soundEnabled, onMedicineAdded]
  );

  const processImageDataUrl = useCallback(
    async (dataUrl: string) => {
      setProcessing(true);
      setToast(null);
      setDraft(null);
      setFrozenFrameUrl(dataUrl);
      videoRef.current?.pause();
      setProgressText("Checking image sharpness...");
      let keepFrozenForReview = false;

      try {
        // 0) Reject clearly blurry images immediately before touching OCR or database
        const sharpness = await measureImageSharpness(dataUrl);
        if (sharpness < MIN_BLUR_VARIANCE) {
          setToast({
            type: "warn",
            text: "Photo is blurry — existing database records were NOT changed. Hold steady in good lighting and capture again.",
          });
          return;
        }

        setProgressText("Analyzing medicine pack...");
        let extracted: ScannedMedicineDraft | null = null;
        let engine: "vision_ai" | "client_ocr" = "client_ocr";
        let confidence: number | null = null;

        // 1) Try optional server-side Vision AI (auto-skipped if GEMINI_API_KEY is not set)
        try {
          const res = await fetch("/api/admin/medicines/scan", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ imageDataUrl: dataUrl }),
          });
          if (res.ok) {
            const json = await res.json();
            if (json.mode === "vision_ai" && json.draft?.medicineName) {
              extracted = json.draft as ScannedMedicineDraft;
              engine = "vision_ai";
              confidence = 95;
            }
          }
        } catch {
          // Fall through cleanly to local browser OCR
        }

        // 2) Client-side OCR fallback via tesseract.js (works 100% locally, no API key needed)
        if (!extracted) {
          setProgressText("Reading printed text (OCR)...");
          const { createWorker } = await import("tesseract.js");
          const worker = await createWorker("eng");
          try {
            const result = await worker.recognize(dataUrl);
            const rawText = result.data?.text || "";
            confidence =
              typeof result.data?.confidence === "number"
                ? result.data.confidence
                : null;
            extracted = parseMedicineOcrText(rawText);
            engine = "client_ocr";
          } finally {
            await worker.terminate();
          }
        }

        if (!extracted || !extracted.medicineName || extracted.medicineName.length < 2) {
          keepFrozenForReview = true;
          setToast({
            type: "warn",
            text: "Medicine name could not be read clearly. Existing data was not changed. Try holding closer in bright light.",
          });
          setDraft(
            extracted || {
              medicineName: "",
              brandName: "",
              genericName: "",
              manufacturer: "",
              category: "Other",
              composition: "",
              strength: "",
              dosageForm: "Tablet",
              mrp: null,
              availability: "Available",
            }
          );
          setDraftEngine(engine);
          return;
        }

        // Guard against blurry/low-confidence OCR auto-overwriting good existing records
        if (
          engine === "client_ocr" &&
          confidence !== null &&
          confidence < MIN_OCR_CONFIDENCE_FOR_AUTO
        ) {
          keepFrozenForReview = true;
          setToast({
            type: "warn",
            text: `Low scan clarity (${Math.round(
              confidence
            )}%). Did NOT auto-update/save to protect existing data — retake a sharper photo or review manually.`,
          });
          setDraft(extracted);
          setDraftEngine(engine);
          return;
        }

        setDraftEngine(engine);

        if (autoAdd) {
          setProgressText("Saving verified scan...");
          await saveMedicineRecord(extracted, engine, confidence);
          // Re-ensure live camera is active for scanning the next medicine
          if (!cameraReady) {
            void startCamera(facingMode);
          }
        } else {
          keepFrozenForReview = true;
          setDraft(extracted);
        }
      } catch (e) {
        setToast({
          type: "err",
          text: e instanceof Error ? e.message : "Scan failed. Please retry.",
        });
      } finally {
        setProcessing(false);
        setProgressText("");
        if (!keepFrozenForReview) {
          resumeLiveCamera();
        }
      }
    },
    [autoAdd, cameraReady, facingMode, resumeLiveCamera, saveMedicineRecord, startCamera]
  );

  const handleCapture = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !cameraReady) return;

    const width = video.videoWidth || 1280;
    const height = video.videoHeight || 720;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, width, height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
    await processImageDataUrl(dataUrl);
  };

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setToast({ type: "err", text: "Please select an image file." });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        void processImageDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleSaveDraft = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft || !draft.medicineName.trim()) return;
    setSavingDraft(true);
    try {
      // Human reviewed/edited this draft manually before saving, so allow save.
      await saveMedicineRecord(draft, draftEngine, null);
      setDraft(null);
      resumeLiveCamera();
      if (!cameraReady) {
        void startCamera(facingMode);
      }
    } catch (err) {
      setToast({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to save.",
      });
    } finally {
      setSavingDraft(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white rounded-none sm:rounded-2xl border-0 sm:border border-slate-200 shadow-2xl w-full max-w-4xl h-[100dvh] sm:h-auto sm:max-h-[94vh] overflow-y-auto flex flex-col">
        {/* Header */}
        <div className="px-3.5 py-3 sm:px-5 sm:py-4 border-b border-slate-200 flex items-center justify-between gap-2 sm:gap-3 sticky top-0 bg-white z-10">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <Camera className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-lg font-extrabold text-slate-900 truncate">
                Medicine Strip Camera Scanner
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-500 truncate">
                Scan pack → Autofill → Auto-add with beep
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (next) playScannerBeep();
              }}
              className="w-9 h-9 flex items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
              title={soundEnabled ? "Mute beep" : "Unmute beep"}
              aria-label="Toggle beep sound"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-emerald-600" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400" />
              )}
            </button>
            <button
              type="button"
              onClick={handleClose}
              className="w-9 h-9 flex items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 cursor-pointer"
              aria-label="Close scanner"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-3.5 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 pb-8 sm:pb-5">
          {/* Left: Live Camera / Controls */}
          <div className="lg:col-span-7 space-y-3 sm:space-y-4">
            {/* Toggles */}
            <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  className="w-4 h-4 accent-emerald-600"
                  checked={autoAdd}
                  onChange={(e) => setAutoAdd(e.target.checked)}
                />
                Auto-add &amp; keep scanning
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  className="w-4 h-4 accent-emerald-600"
                  checked={autoPublish}
                  onChange={(e) => setAutoPublish(e.target.checked)}
                />
                Publish immediately
              </label>
            </div>

            {toast && (
              <div
                className={`rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm border flex items-start gap-2.5 ${
                  toast.type === "ok"
                    ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                    : toast.type === "warn"
                    ? "bg-amber-50 border-amber-200 text-amber-800"
                    : "bg-rose-50 border-rose-200 text-rose-800"
                }`}
              >
                {toast.type === "ok" ? (
                  <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 shrink-0 mt-0.5 text-emerald-600" />
                ) : (
                  <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5 shrink-0 mt-0.5" />
                )}
                <span className="font-medium break-words min-w-0">{toast.text}</span>
              </div>
            )}

            {/* Camera Viewport */}
            <div className="relative rounded-2xl overflow-hidden bg-slate-950 aspect-[3/4] sm:aspect-[4/3] max-h-[52dvh] sm:max-h-none w-full flex items-center justify-center border border-slate-800">
              <video
                ref={videoRef}
                playsInline
                muted
                className={`w-full h-full object-cover ${
                  cameraReady && !frozenFrameUrl ? "opacity-100" : "opacity-0"
                }`}
              />
              {frozenFrameUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={frozenFrameUrl}
                  alt="Captured medicine photo"
                  className="absolute inset-0 w-full h-full object-contain bg-slate-950"
                />
              )}
              <canvas ref={canvasRef} className="hidden" />

              {/* Scan Frame Guide */}
              {cameraReady && !processing && !frozenFrameUrl && (
                <div className="pointer-events-none absolute inset-4 sm:inset-10 border-2 border-emerald-400/80 rounded-2xl flex items-end justify-center pb-2.5 sm:pb-3 px-2">
                  <span className="px-2.5 sm:px-3 py-1 rounded-full bg-slate-950/75 text-emerald-300 text-[10px] sm:text-[11px] font-semibold text-center leading-tight">
                    Align medicine name, salt &amp; MRP inside frame
                  </span>
                </div>
              )}

              {/* Processing overlay over frozen still image */}
              {processing && (
                <div className="absolute inset-0 bg-slate-950/55 flex flex-col items-center justify-center gap-3 text-white px-4 text-center">
                  <span className="px-3 py-1 rounded-full bg-emerald-600/90 text-white text-[11px] font-bold uppercase tracking-wider">
                    Photo Captured
                  </span>
                  <Loader2 className="w-9 h-9 text-emerald-300 animate-spin" />
                  <div className="text-sm font-bold">{progressText || "Scanning..."}</div>
                  <div className="text-xs text-slate-200">
                    Reading this still photo — live camera resumes automatically
                  </div>
                </div>
              )}

              {/* Fallback when camera unavailable */}
              {!cameraReady && !processing && !frozenFrameUrl && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-5 text-center text-slate-300">
                  <ScanLine className="w-9 h-9 sm:w-10 sm:h-10 text-emerald-400" />
                  <p className="text-xs sm:text-sm font-medium max-w-xs">
                    {cameraError || "Starting camera..."}
                  </p>
                  <button
                    type="button"
                    onClick={() => void startCamera(facingMode)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Retry Camera
                  </button>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2.5 sm:gap-3">
              {frozenFrameUrl && !processing ? (
                <button
                  type="button"
                  onClick={() => {
                    setDraft(null);
                    resumeLiveCamera();
                  }}
                  className="col-span-2 sm:flex-1 sm:min-w-[180px] inline-flex items-center justify-center gap-2 px-5 py-3.5 sm:py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-sm cursor-pointer active:scale-[0.99]"
                >
                  <RefreshCw className="w-4 h-4 shrink-0" />
                  Retake / Open Live Camera
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!cameraReady || processing}
                  onClick={() => void handleCapture()}
                  className="col-span-2 sm:flex-1 sm:min-w-[180px] inline-flex items-center justify-center gap-2 px-5 py-3.5 sm:py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-sm shadow-sm cursor-pointer active:scale-[0.99]"
                >
                  <Camera className="w-4 h-4 shrink-0" />
                  {processing ? "Scanning Captured Photo..." : "Capture & Scan Medicine"}
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  setFacingMode((m) => (m === "environment" ? "user" : "environment"))
                }
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold cursor-pointer"
                title="Switch camera"
              >
                <RefreshCw className="w-4 h-4 shrink-0" />
                Flip Camera
              </button>

              <label className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold cursor-pointer">
                <Upload className="w-4 h-4 shrink-0" />
                Upload Photo
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileUpload}
                  className="sr-only"
                />
              </label>
            </div>

            <p className="text-[11px] text-slate-500 leading-relaxed">
              Always double-check scanned medicine name, strength, and MRP before
              publishing publicly. Tip: adding optional <code>GEMINI_API_KEY</code> in{" "}
              <code>.env.local</code> enables high-accuracy AI Vision extraction;
              otherwise free browser OCR is used automatically.
            </p>
          </div>

          {/* Right: Review Draft OR Session Scanned History */}
          <div className="lg:col-span-5 space-y-4">
            {draft ? (
              <form
                onSubmit={handleSaveDraft}
                className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3.5 sm:p-4 space-y-3 text-xs"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-sm text-slate-900">
                    Review Autofilled Details
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setDraft(null);
                      resumeLiveCamera();
                    }}
                    className="text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    Discard
                  </button>
                </div>

                <div>
                  <label className="block font-semibold mb-1">Medicine Name *</label>
                  <input
                    required
                    value={draft.medicineName}
                    onChange={(e) =>
                      setDraft({ ...draft, medicineName: e.target.value })
                    }
                    className="w-full px-3 py-2 text-base sm:text-xs rounded-lg border border-slate-300 bg-white"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-semibold mb-1">Brand</label>
                    <input
                      value={draft.brandName}
                      onChange={(e) =>
                        setDraft({ ...draft, brandName: e.target.value })
                      }
                      className="w-full px-3 py-2 text-base sm:text-xs rounded-lg border border-slate-300 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Strength</label>
                    <input
                      value={draft.strength}
                      onChange={(e) =>
                        setDraft({ ...draft, strength: e.target.value })
                      }
                      className="w-full px-3 py-2 text-base sm:text-xs rounded-lg border border-slate-300 bg-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Generic Name</label>
                  <input
                    value={draft.genericName}
                    onChange={(e) =>
                      setDraft({ ...draft, genericName: e.target.value })
                    }
                    className="w-full px-3 py-2 text-base sm:text-xs rounded-lg border border-slate-300 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Manufacturer</label>
                  <input
                    value={draft.manufacturer}
                    onChange={(e) =>
                      setDraft({ ...draft, manufacturer: e.target.value })
                    }
                    className="w-full px-3 py-2 text-base sm:text-xs rounded-lg border border-slate-300 bg-white"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-semibold mb-1">Category</label>
                    <select
                      value={draft.category}
                      onChange={(e) =>
                        setDraft({ ...draft, category: e.target.value })
                      }
                      className="w-full px-3 py-2 text-base sm:text-xs rounded-lg border border-slate-300 bg-white"
                    >
                      {MEDICINE_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">MRP (₹)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={draft.mrp ?? ""}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          mrp: e.target.value === "" ? null : Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 text-base sm:text-xs rounded-lg border border-slate-300 bg-white"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={savingDraft}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-sm cursor-pointer"
                >
                  {savingDraft ? "Saving..." : "Save & Scan Next"}
                </button>
              </form>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3 h-full">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-slate-900">
                    Added This Session ({sessionItems.length})
                  </h3>
                </div>
                {sessionItems.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-500 space-y-2">
                    <Camera className="w-8 h-8 text-slate-300 mx-auto" />
                    <p>
                      Captured medicines will appear here with a beep confirmation,
                      ready for rapid back-to-back scanning.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200 max-h-80 overflow-y-auto pr-1">
                    {sessionItems.map((item) => (
                      <div key={`${item.id}-${item.time}`} className="py-2.5 text-xs">
                        <div className="font-bold text-slate-900 flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5 min-w-0">
                            <CheckCircle2
                              className={`w-3.5 h-3.5 shrink-0 ${
                                item.action === "updated"
                                  ? "text-blue-600"
                                  : "text-emerald-600"
                              }`}
                            />
                            <span className="truncate">{item.name}</span>
                          </span>
                          <span
                            className={`shrink-0 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                              item.action === "updated"
                                ? "bg-blue-100 text-blue-700"
                                : "bg-emerald-100 text-emerald-700"
                            }`}
                          >
                            {item.action === "updated" ? "Updated" : "Added"}
                          </span>
                        </div>
                        <div className="text-slate-500 mt-0.5 pl-5">
                          {item.strength || "—"} ·{" "}
                          {item.mrp !== null ? `₹${item.mrp.toFixed(2)}` : "No MRP"} ·{" "}
                          {item.engine === "vision_ai" ? "Gemini AI" : "Local OCR"} ·{" "}
                          {item.time}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
