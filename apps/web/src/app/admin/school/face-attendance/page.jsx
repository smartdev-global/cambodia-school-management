'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import Link from 'next/link';
import {
  ScanFace,
  Camera,
  CameraOff,
  UserPlus,
  BarChart3,
  ShieldCheck,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Clock,
  LogOut,
  BellRing,
  ClipboardCheck,
  RefreshCw,
  Loader2,
  Lock,
  Sparkles,
  QrCode,
  Users,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { AdminShell } from '@/components/admin/AdminShell';
import { ConfirmModal, LoadingSkeleton, ErrorBanner, EmptyState } from '@/components/admin/AdminUi';
import { adminFetch } from '@/lib/api';
import { useToast } from '@/context/ToastContext';

const MODEL_CDN_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/';

const EVENT_BADGES = {
  check_in: { label: 'Check-In', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  late: { label: 'Late', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  check_out: { label: 'Check-Out', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  absent: { label: 'Absent', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
};

const ACTION_STYLES = {
  check_in: {
    label: 'Checked In',
    cls: 'bg-emerald-50 border-emerald-300 text-emerald-800',
    icon: CheckCircle2,
  },
  check_out: {
    label: 'Checked Out',
    cls: 'bg-blue-50 border-blue-300 text-blue-800',
    icon: LogOut,
  },
  already_checked_in: {
    label: 'Already Checked In',
    cls: 'bg-amber-50 border-amber-300 text-amber-800',
    icon: Clock,
  },
  completed_day: {
    label: 'Day Complete',
    cls: 'bg-slate-50 border-slate-300 text-slate-800',
    icon: CheckCircle2,
  },
};

function formatDateTime(val) {
  if (!val) return '—';
  try {
    return new Date(val).toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(val);
  }
}

function playScanChime(kind = 'success') {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    const now = ctx.currentTime;
    if (kind === 'late') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.setValueAtTime(440, now + 0.14);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.start(now);
      osc.stop(now + 0.35);
    } else if (kind === 'error') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(210, now);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.26);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, now); // D5
      osc.frequency.setValueAtTime(880, now + 0.1); // A5
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc.start(now);
      osc.stop(now + 0.33);
    }
  } catch {
    // Ignore audio errors on restricted devices
  }
}

export default function FaceAttendancePage() {
  const { toast } = useToast();
  const [tab, setTab] = useState('kiosk');
  const [role, setRole] = useState(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search).get('role');
      return p === 'teacher' ? 'teacher' : 'student';
    }
    return 'student';
  });
  const isTeacher = role === 'teacher';
  const [branchId, setBranchId] = useState(() =>
    typeof window !== 'undefined' ? localStorage.getItem('admin_branch_id') || '' : ''
  );

  // AI model & camera state
  const faceApiRef = useRef(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const autoScanTimerRef = useRef(null);
  const scanningBusyRef = useRef(false);
  const modelsLoadedRef = useRef(false);
  const startingCameraRef = useRef(false);
  const userStoppedRef = useRef(false);

  const [modelsStatus, setModelsStatus] = useState('idle'); // idle | loading | ready | error
  const [modelsError, setModelsError] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');

  // Kiosk state
  const [scanMode, setScanMode] = useState('auto'); // auto | check_in | check_out
  const [autoScan, setAutoScan] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [threshold, setThreshold] = useState(0.48);
  const [scanning, setScanning] = useState(false);
  const [lastResult, setLastResult] = useState(null); // { ok, action, student, time, status, confidence, message }
  const [sessionScans, setSessionScans] = useState([]);

  // Enrollment state
  const [students, setStudents] = useState([]);
  const [enrolled, setEnrolled] = useState([]);
  const [loadingEnroll, setLoadingEnroll] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [samples, setSamples] = useState([]); // array of 128-number arrays
  const [capturingSample, setCapturingSample] = useState(false);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [consentGuardianName, setConsentGuardianName] = useState('');
  const [savingEnroll, setSavingEnroll] = useState(false);
  const [deletingStudentId, setDeletingStudentId] = useState('');

  // Analytics state
  const [analytics, setAnalytics] = useState(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [notifyingAbsent, setNotifyingAbsent] = useState(false);
  const [confirmState, setConfirmState] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Listen to top-bar branch switcher
  useEffect(() => {
    const handler = (e) => setBranchId(e.detail || '');
    window.addEventListener('admin-branch-change', handler);
    return () => window.removeEventListener('admin-branch-change', handler);
  }, []);

  const stopCamera = useCallback(() => {
    if (autoScanTimerRef.current) {
      clearInterval(autoScanTimerRef.current);
      autoScanTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const loadFaceModels = useCallback(async () => {
    if (modelsLoadedRef.current && faceApiRef.current) return true;
    setModelsStatus('loading');
    setModelsError('');
    try {
      const faceapi = await import('@vladmandic/face-api');
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_CDN_URL),
        faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_CDN_URL),
        faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_CDN_URL),
      ]);
      faceApiRef.current = faceapi;
      modelsLoadedRef.current = true;
      setModelsStatus('ready');
      return true;
    } catch (err) {
      setModelsStatus('error');
      setModelsError(
        err?.message ||
          'Unable to load AI face recognition models from CDN. Please check internet connection or use Manual Roll Call.'
      );
      return false;
    }
  }, []);

  const startCamera = useCallback(async () => {
    if (startingCameraRef.current) return;
    startingCameraRef.current = true;
    userStoppedRef.current = false;
    setCameraError('');
    try {
      const ok = await loadFaceModels();
      if (!ok) return;

      if (!navigator?.mediaDevices?.getUserMedia) {
        setCameraError('Camera API is not supported in this browser or requires HTTPS / localhost.');
        return;
      }

      // Reuse existing live stream when switching between Kiosk and Enroll tabs
      let stream = streamRef.current;
      const hasLiveTrack = stream?.getVideoTracks?.().some((t) => t.readyState === 'live');
      if (!hasLiveTrack) {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'user',
            width: { ideal: 640 },
            height: { ideal: 480 },
          },
          audio: false,
        });
        streamRef.current = stream;
      }

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setCameraActive(true);
    } catch (err) {
      setCameraError(
        err?.name === 'NotAllowedError'
          ? 'Camera permission denied. Please allow camera access in browser settings or use Manual Roll Call.'
          : err?.message || 'Failed to open camera device.'
      );
    } finally {
      startingCameraRef.current = false;
    }
  }, [loadFaceModels]);

  // Auto-start camera on Kiosk & Enroll tabs; stop when leaving to Analytics
  useEffect(() => {
    if (tab === 'analytics') {
      userStoppedRef.current = false;
      stopCamera();
      return;
    }
    if (!userStoppedRef.current) {
      startCamera();
    }
  }, [tab, startCamera, stopCamera]);

  const detectSingleFaceDescriptor = useCallback(async () => {
    const faceapi = faceApiRef.current;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!faceapi || !video || video.readyState < 2) return null;

    const detection = await faceapi
      .detectSingleFace(video, new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 }))
      .withFaceLandmarks()
      .withFaceDescriptor();

    if (canvas) {
      const displaySize = { width: video.videoWidth || 640, height: video.videoHeight || 480 };
      if (canvas.width !== displaySize.width || canvas.height !== displaySize.height) {
        canvas.width = displaySize.width;
        canvas.height = displaySize.height;
      }
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (detection) {
        const box = detection.detection.box;
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 3;
        ctx.strokeRect(box.x, box.y, box.width, box.height);
        ctx.fillStyle = 'rgba(16, 185, 129, 0.9)';
        ctx.fillRect(box.x, Math.max(0, box.y - 24), 140, 22);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText('Face Detected', box.x + 8, Math.max(15, box.y - 8));
      }
    }

    return detection ? Array.from(detection.descriptor) : null;
  }, []);

  const performScan = useCallback(async () => {
    if (scanningBusyRef.current || !cameraActive) return;
    scanningBusyRef.current = true;
    setScanning(true);
    try {
      const descriptor = await detectSingleFaceDescriptor();
      if (!descriptor) {
        setScanning(false);
        scanningBusyRef.current = false;
        return;
      }
      const scanUrl = isTeacher
        ? '/admin/school/face-attendance/teachers/scan'
        : '/admin/school/face-attendance/scan';
      const res = await adminFetch(scanUrl, {
        method: 'POST',
        body: JSON.stringify({
          descriptor,
          branchId: branchId || undefined,
          threshold,
          mode: scanMode,
        }),
      });
      const d = res.data;
      const entry = {
        ok: true,
        ...d,
        message: res.message || 'Attendance recorded',
        at: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      };
      setLastResult(entry);
      setSessionScans((prev) => [entry, ...prev].slice(0, 12));
      if (d.action === 'check_in' || d.action === 'check_out') {
        if (soundEnabled) playScanChime(d.status === 'late' ? 'late' : 'success');
        toast.success(res.message || 'Attendance recorded');
      }
    } catch (err) {
      if (soundEnabled) playScanChime('error');
      setLastResult({
        ok: false,
        message: err?.message || 'Face not recognized',
        at: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      });
    } finally {
      setScanning(false);
      scanningBusyRef.current = false;
    }
  }, [branchId, cameraActive, detectSingleFaceDescriptor, isTeacher, scanMode, soundEnabled, threshold, toast]);

  // Auto-fade match banner after 6s for next person
  useEffect(() => {
    if (!lastResult) return;
    const t = setTimeout(() => setLastResult(null), 6000);
    return () => clearTimeout(t);
  }, [lastResult]);

  // Track fullscreen state
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const toggleFullscreen = () => {
    try {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.();
      } else {
        document.exitFullscreen?.();
      }
    } catch {
      // Ignore fullscreen denial
    }
  };

  // Auto-scan interval on Kiosk tab
  useEffect(() => {
    if (autoScanTimerRef.current) {
      clearInterval(autoScanTimerRef.current);
      autoScanTimerRef.current = null;
    }
    if (tab === 'kiosk' && cameraActive && autoScan) {
      autoScanTimerRef.current = setInterval(() => {
        performScan();
      }, 2800);
    }
    return () => {
      if (autoScanTimerRef.current) {
        clearInterval(autoScanTimerRef.current);
        autoScanTimerRef.current = null;
      }
    };
  }, [tab, cameraActive, autoScan, performScan]);

  const loadEnrollmentData = useCallback(async () => {
    setLoadingEnroll(true);
    setErrorMsg('');
    try {
      const q = branchId ? `?branchId=${encodeURIComponent(branchId)}` : '';
      const qPeople = branchId
        ? `?branchId=${encodeURIComponent(branchId)}&limit=250`
        : '?limit=250';
      const enrUrl = isTeacher
        ? `/admin/school/face-attendance/teachers/enrolled${q}`
        : `/admin/school/face-attendance/enrolled${q}`;
      const listUrl = isTeacher
        ? `/admin/school/teachers${qPeople}`
        : `/admin/school/students${qPeople}`;
      const [enrRes, listRes] = await Promise.all([
        adminFetch(enrUrl),
        adminFetch(listUrl),
      ]);
      setEnrolled(enrRes.data || []);
      setStudents(listRes.data || []);
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to load enrollment data');
    } finally {
      setLoadingEnroll(false);
    }
  }, [branchId, isTeacher]);

  const loadAnalytics = useCallback(async () => {
    setLoadingAnalytics(true);
    setErrorMsg('');
    try {
      const q = branchId ? `?branchId=${encodeURIComponent(branchId)}` : '';
      const url = isTeacher
        ? `/admin/school/face-attendance/teachers/analytics${q}`
        : `/admin/school/face-attendance/analytics${q}`;
      const res = await adminFetch(url);
      setAnalytics(res.data || null);
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to load face attendance analytics');
    } finally {
      setLoadingAnalytics(false);
    }
  }, [branchId, isTeacher]);

  useEffect(() => {
    if (tab === 'enroll') loadEnrollmentData();
    if (tab === 'analytics') loadAnalytics();
  }, [tab, branchId, role, loadEnrollmentData, loadAnalytics]);

  // Pre-fill guardian name when selecting student
  useEffect(() => {
    if (isTeacher || !selectedStudentId) return;
    const st = students.find((s) => String(s._id) === String(selectedStudentId));
    if (st?.guardianName && !consentGuardianName) {
      setConsentGuardianName(st.guardianName);
    }
  }, [isTeacher, selectedStudentId, students, consentGuardianName]);

  const handleCaptureSample = async () => {
    if (!cameraActive) {
      toast.error('Please start the camera first');
      return;
    }
    if (samples.length >= 3) {
      toast.info('Maximum 3 samples captured. Click Save or Reset.');
      return;
    }
    setCapturingSample(true);
    try {
      const descriptor = await detectSingleFaceDescriptor();
      if (!descriptor) {
        toast.error('No face detected. Please look straight at the camera with good lighting.');
        return;
      }
      setSamples((prev) => [...prev, descriptor]);
      toast.success(`Captured sample ${samples.length + 1} of 3`);
    } catch (err) {
      toast.error(err?.message || 'Failed to capture face sample');
    } finally {
      setCapturingSample(false);
    }
  };

  const handleSaveEnrollment = async (e) => {
    e.preventDefault();
    if (!selectedStudentId) {
      toast.error(isTeacher ? 'Please select a teacher/staff member' : 'Please select a student');
      return;
    }
    if (samples.length === 0) {
      toast.error('Please capture at least 1 face sample');
      return;
    }
    if (!consentAccepted) {
      toast.error(isTeacher ? 'Staff biometric consent is required' : 'Guardian biometric consent is required');
      return;
    }
    setSavingEnroll(true);
    try {
      const enrollUrl = isTeacher
        ? '/admin/school/face-attendance/teachers/enroll'
        : '/admin/school/face-attendance/enroll';
      const payload = isTeacher
        ? { teacherId: selectedStudentId, descriptors: samples, consentAccepted }
        : {
            studentId: selectedStudentId,
            descriptors: samples,
            consentAccepted,
            consentGuardianName: consentGuardianName.trim(),
          };
      const res = await adminFetch(enrollUrl, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      toast.success(res.message || 'Face enrolled securely');
      setSamples([]);
      setConsentAccepted(false);
      setConsentGuardianName('');
      setSelectedStudentId('');
      await loadEnrollmentData();
    } catch (err) {
      toast.error(err?.message || 'Failed to enroll face');
    } finally {
      setSavingEnroll(false);
    }
  };

  const handleDeleteBiometric = (personId, name) => {
    setConfirmState({
      title: 'Delete Biometric Data',
      message: `Permanently delete encrypted face biometric data for ${name}?`,
      confirmText: 'Delete Biometric',
      variant: 'danger',
      action: async () => {
        setDeletingStudentId(personId);
        try {
          const delUrl = isTeacher
            ? `/admin/school/face-attendance/teachers/enroll/${personId}`
            : `/admin/school/face-attendance/enroll/${personId}`;
          const res = await adminFetch(delUrl, {
            method: 'DELETE',
          });
          toast.success(res.message || 'Biometric data deleted');
          await loadEnrollmentData();
        } catch (err) {
          toast.error(err?.message || 'Failed to delete biometric data');
        } finally {
          setDeletingStudentId('');
        }
      },
    });
  };

  const handleNotifyAbsent = () => {
    const count = analytics?.kpis?.unmarkedCount ?? 0;
    if (count === 0) {
      toast.info('All active students already have attendance recorded today.');
      return;
    }
    setConfirmState({
      title: 'Mark Absent & Notify Parents',
      message: `Mark ${count} unscanned active student(s) as ABSENT today and send parent notifications?`,
      confirmText: 'Mark Absent & Notify',
      variant: 'danger',
      action: async () => {
        setNotifyingAbsent(true);
        try {
          const res = await adminFetch('/admin/school/face-attendance/notify-absent', {
            method: 'POST',
            body: JSON.stringify({ branchId: branchId || undefined }),
          });
          toast.success(res.message || 'Absent alerts sent');
          await loadAnalytics();
        } catch (err) {
          toast.error(err?.message || 'Failed to notify absent parents');
        } finally {
          setNotifyingAbsent(false);
        }
      },
    });
  };

  const enrolledIds = new Set(
    enrolled.map((e) => {
      const ref = isTeacher ? e.teacherId : e.studentId;
      return String(ref?._id || ref);
    })
  );

  const handleSwitchRole = (nextRole) => {
    if (nextRole === role) return;
    setRole(nextRole);
    setSelectedStudentId('');
    setSamples([]);
    setConsentAccepted(false);
    setConsentGuardianName('');
    setLastResult(null);
    setSessionScans([]);
    setEnrolled([]);
    setStudents([]);
    setAnalytics(null);
  };

  return (
    <AdminShell
      title="AI Face Recognition Attendance"
      subtitle="Privacy-first browser AI kiosk • AES-256-GCM encrypted face vectors • Instant parent alerts"
      requiredPermission="school.attendance.manage"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={isTeacher ? '/admin/school/teacher-attendance' : '/admin/school/attendance'}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
          >
            <ClipboardCheck className="w-4 h-4" />
            Manual Roll Call
          </Link>
          <Link
            href={isTeacher ? '/admin/school/teacher-attendance' : '/admin/school/attendance'}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
          >
            <QrCode className="w-4 h-4" />
            Wall QR Poster
          </Link>
        </div>
      }
    >
      {/* Tabs + Role Switcher */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
            <button
              type="button"
              onClick={() => handleSwitchRole('student')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition ${
                role === 'student' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              Students
            </button>
            <button
              type="button"
              onClick={() => handleSwitchRole('teacher')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition ${
                role === 'teacher' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Teachers
            </button>
          </div>

          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setTab('kiosk')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition ${
                tab === 'kiosk' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Camera className="w-4 h-4" />
              Live Camera Kiosk
            </button>
            <button
              type="button"
              onClick={() => setTab('enroll')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition ${
                tab === 'enroll' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <UserPlus className="w-4 h-4" />
              Enroll Faces
            </button>
            <button
              type="button"
              onClick={() => setTab('analytics')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition ${
                tab === 'analytics' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              {isTeacher ? 'Analytics' : 'Analytics & Parent Alerts'}
            </button>
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-semibold">
          <Lock className="w-3.5 h-3.5" />
          Zero raw photos stored • 128-d AES-256-GCM vectors
        </div>
      </div>

      {errorMsg && <ErrorBanner message={errorMsg} onRetry={tab === 'enroll' ? loadEnrollmentData : loadAnalytics} />}

      {/* ================= TAB 1: LIVE KIOSK ================= */}
      {tab === 'kiosk' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ScanFace className="w-5 h-5 text-blue-600" />
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    {isTeacher ? 'Teacher / Staff Face Check-In / Check-Out Kiosk' : 'Student Face Check-In / Check-Out Kiosk'}
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    {isTeacher
                      ? 'Auto-detects late arrivals from 07:30 start time + 15m grace period'
                      : 'Auto-detects late arrivals from student shift start time + 15m grace period'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {!cameraActive ? (
                  <button
                    type="button"
                    onClick={startCamera}
                    disabled={modelsStatus === 'loading'}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-60"
                  >
                    {modelsStatus === 'loading' ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Loading AI Models...
                      </>
                    ) : (
                      <>
                        <Camera className="w-4 h-4" />
                        Start Camera
                      </>
                    )}
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={performScan}
                      disabled={scanning}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-white text-xs font-semibold disabled:opacity-60 ${
                        scanMode === 'check_out'
                          ? 'bg-blue-600 hover:bg-blue-700'
                          : 'bg-emerald-600 hover:bg-emerald-700'
                      }`}
                    >
                      {scanning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                      {scanMode === 'check_in'
                        ? 'Scan Check-In'
                        : scanMode === 'check_out'
                          ? 'Scan Check-Out'
                          : 'Scan Now'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        userStoppedRef.current = true;
                        stopCamera();
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold"
                    >
                      <CameraOff className="w-4 h-4" />
                      Stop
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Check-In / Check-Out Mode Selector */}
            <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Scan Mode
              </span>
              <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 gap-0.5">
                <button
                  type="button"
                  onClick={() => setScanMode('auto')}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                    scanMode === 'auto'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Auto (IN / OUT)
                </button>
                <button
                  type="button"
                  onClick={() => setScanMode('check_in')}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                    scanMode === 'check_in'
                      ? 'bg-emerald-600 text-white'
                      : 'text-emerald-700 hover:bg-emerald-50'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Check-In
                </button>
                <button
                  type="button"
                  onClick={() => setScanMode('check_out')}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                    scanMode === 'check_out'
                      ? 'bg-blue-600 text-white'
                      : 'text-blue-700 hover:bg-blue-50'
                  }`}
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Check-Out
                </button>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSoundEnabled((v) => !v)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold border ${
                    soundEnabled
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-white text-slate-500 border-slate-200'
                  }`}
                  title="Toggle sound chime"
                >
                  {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold border bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                  title="Toggle fullscreen kiosk mode"
                >
                  {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* Camera viewport */}
            <div className="relative bg-slate-950 aspect-video flex items-center justify-center overflow-hidden">
              {cameraActive && (
                <div
                  className={`absolute top-3 left-3 z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold text-white shadow ${
                    scanMode === 'check_in'
                      ? 'bg-emerald-600/90'
                      : scanMode === 'check_out'
                        ? 'bg-blue-600/90'
                        : 'bg-slate-900/80'
                  }`}
                >
                  {scanMode === 'check_in'
                    ? 'CHECK-IN MODE'
                    : scanMode === 'check_out'
                      ? 'CHECK-OUT MODE'
                      : 'AUTO IN / OUT'}
                </div>
              )}
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                className={`w-full h-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
              />
              <canvas
                ref={canvasRef}
                className={`absolute inset-0 w-full h-full object-cover pointer-events-none ${cameraActive ? 'block' : 'hidden'}`}
              />
              {!cameraActive && (
                <div className="text-center px-6 py-10 max-w-md">
                  <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-slate-800 flex items-center justify-center">
                    <ScanFace className="w-7 h-7 text-slate-300" />
                  </div>
                  <p className="text-sm font-semibold text-white">Camera is ready</p>
                  <p className="text-xs text-slate-400 mt-1">
                    Click <strong className="text-white">Start Camera</strong> to load the in-browser AI model and begin automatic check-in / check-out.
                  </p>
                  {modelsError && (
                    <div className="mt-4 p-3 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-200 text-xs text-left">
                      {modelsError}
                    </div>
                  )}
                  {cameraError && (
                    <div className="mt-4 p-3 rounded-xl bg-amber-950/70 border border-amber-800 text-amber-200 text-xs text-left">
                      {cameraError}
                    </div>
                  )}
                </div>
              )}
              {cameraActive && scanning && (
                <div className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900/80 text-white text-[11px] font-semibold">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                  Matching...
                </div>
              )}
            </div>

            {/* Controls bar */}
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoScan}
                  onChange={(e) => setAutoScan(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                Auto-scan every 2.8s when face is visible
              </label>

              <div className="flex items-center gap-2 text-xs text-slate-600">
                <span className="font-semibold">Strictness:</span>
                <input
                  type="range"
                  min={0.34}
                  max={0.62}
                  step={0.02}
                  value={threshold}
                  onChange={(e) => setThreshold(Number(e.target.value))}
                  className="w-24 accent-blue-600"
                />
                <span className="font-mono text-[11px] bg-white border border-slate-200 px-1.5 py-0.5 rounded">
                  {threshold.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Live Match Banner */}
            {lastResult && (
              <div className="p-4 border-t border-slate-100">
                {lastResult.ok ? (
                  (() => {
                    const style = ACTION_STYLES[lastResult.action] || ACTION_STYLES.check_in;
                    const Icon = style.icon;
                    return (
                      <div className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${style.cls}`}>
                        <div className="flex items-center gap-3">
                          <Icon className="w-7 h-7 shrink-0" />
                          <div>
                            <p className="text-sm font-bold">
                              {lastResult.student?.fullNameEn}{' '}
                              {lastResult.student?.fullNameKm ? `• ${lastResult.student.fullNameKm}` : ''}
                            </p>
                            <p className="text-xs opacity-90">{lastResult.message}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="inline-block px-2.5 py-1 rounded-full bg-white/80 text-[11px] font-bold">
                            {style.label} • {lastResult.confidence}% match
                          </span>
                          <p className="text-[11px] opacity-80 mt-1">{lastResult.time || lastResult.at}</p>
                        </div>
                      </div>
                    );
                  })()
                ) : (
                  <div className="p-3.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 flex items-center gap-2.5 text-xs font-medium">
                    <AlertTriangle className="w-5 h-5 shrink-0" />
                    <span>{lastResult.message}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right sidebar: Session Scans */}
          <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col">
            <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Recent Scans (This Session)</h3>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                {sessionScans.length}
              </span>
            </div>
            <div className="p-4 space-y-2.5 flex-1 overflow-y-auto max-h-[480px]">
              {sessionScans.length === 0 ? (
                <div className="text-center py-10 text-xs text-slate-400">
                  No face scans recorded in this session yet.
                  <br />
                  Start camera to check in students automatically.
                </div>
              ) : (
                sessionScans.map((s, idx) => (
                  <div key={`${s.student?._id || idx}-${s.at}`} className="p-3 rounded-xl border border-slate-100 bg-slate-50/70">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-slate-900">{s.student?.fullNameEn}</p>
                        <p className="text-[11px] text-slate-500">
                          {s.student?.studentCode} • {s.student?.gradeLevel || '—'}
                        </p>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          EVENT_BADGES[s.action === 'check_out' ? 'check_out' : s.status]?.cls ||
                          'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}
                      >
                        {s.action === 'check_out' ? 'OUT' : s.status === 'late' ? 'LATE' : 'IN'}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                      <span>{s.time || s.at}</span>
                      <span>{s.confidence}% match</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 2: ENROLL FACES ================= */}
      {tab === 'enroll' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Enroll Student Face</h2>
              {!cameraActive ? (
                <button
                  type="button"
                  onClick={startCamera}
                  disabled={modelsStatus === 'loading'}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-60"
                >
                  {modelsStatus === 'loading' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
                  Open Camera
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    userStoppedRef.current = true;
                    stopCamera();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 text-xs font-semibold"
                >
                  <CameraOff className="w-3.5 h-3.5" />
                  Close
                </button>
              )}
            </div>

            <div className="relative bg-slate-950 rounded-xl aspect-video overflow-hidden flex items-center justify-center">
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                className={`w-full h-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
              />
              <canvas
                ref={canvasRef}
                className={`absolute inset-0 w-full h-full object-cover pointer-events-none ${cameraActive ? 'block' : 'hidden'}`}
              />
              {!cameraActive && (
                <p className="text-xs text-slate-400 px-4 text-center">
                  Open camera to capture 1–3 clear face samples (no photo is saved to disk).
                </p>
              )}
            </div>

            <form onSubmit={handleSaveEnrollment} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isTeacher ? 'Teacher / Staff *' : 'Student *'}
                </label>
                <select
                  value={selectedStudentId}
                  onChange={(e) => {
                    setSelectedStudentId(e.target.value);
                    setConsentGuardianName('');
                  }}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">{isTeacher ? '-- Select Teacher / Staff --' : '-- Select Student --'}</option>
                  {students.map((st) => {
                    const code = isTeacher ? st.staffCode : st.studentCode;
                    const name = isTeacher ? st.fullName?.en || st.fullName?.km || st.staffCode : st.fullNameEn;
                    const extra = isTeacher ? st.position?.en || st.department || '' : st.gradeLevel || '';
                    return (
                      <option key={st._id} value={st._id}>
                        {code} — {name}
                        {extra ? ` (${extra})` : ''}
                        {enrolledIds.has(String(st._id)) ? ' ✓ Enrolled' : ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleCaptureSample}
                  disabled={!cameraActive || capturingSample || samples.length >= 3}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-50"
                >
                  {capturingSample ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
                  Capture Sample ({samples.length}/3)
                </button>
                {samples.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSamples([])}
                    className="text-xs font-semibold text-rose-600 hover:underline"
                  >
                    Reset Samples
                  </button>
                )}
              </div>

              {samples.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {samples.map((_, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-semibold"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Sample #{i + 1} captured
                    </span>
                  ))}
                </div>
              )}

              {!isTeacher && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Parent / Guardian Name (Consent Record)
                  </label>
                  <input
                    type="text"
                    value={consentGuardianName}
                    onChange={(e) => setConsentGuardianName(e.target.value)}
                    placeholder="e.g. Sokha Mean"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              )}

              <label className="flex items-start gap-2 text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentAccepted}
                  onChange={(e) => setConsentAccepted(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>
                  {isTeacher
                    ? 'I confirm that staff biometric consent has been obtained. Only an encrypted 128-d mathematical vector will be stored (never the raw photo).'
                    : 'I confirm that guardian biometric consent has been obtained. Only an encrypted 128-d mathematical vector will be stored (never the raw photo).'}
                </span>
              </label>

              <button
                type="submit"
                disabled={savingEnroll || !selectedStudentId || samples.length === 0 || !consentAccepted}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-50"
              >
                {savingEnroll ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                Save Encrypted Face Profile
              </button>
            </form>
          </div>

          {/* Enrolled List */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  {isTeacher ? `Enrolled Teachers (${enrolled.length})` : `Enrolled Students (${enrolled.length})`}
                </h2>
                <p className="text-[11px] text-slate-500">Encrypted biometric profiles active for Face AI check-in</p>
              </div>
              <button
                type="button"
                onClick={loadEnrollmentData}
                className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600"
                title="Refresh"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            {loadingEnroll ? (
              <div className="p-5">
                <LoadingSkeleton rows={4} />
              </div>
            ) : enrolled.length === 0 ? (
              <div className="p-8">
                <EmptyState
                  title="No enrolled faces yet"
                  message="Select a person on the left, capture 1–3 camera samples, and save with biometric consent."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-100">
                    <tr>
                      <th className="px-4 py-3">{isTeacher ? 'Teacher / Staff' : 'Student'}</th>
                      <th className="px-4 py-3">Security</th>
                      <th className="px-4 py-3">{isTeacher ? 'Consent Date' : 'Consent By'}</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {enrolled.map((item) => {
                      const person = isTeacher ? item.teacherId : item.studentId;
                      if (!person) return null;
                      const personName = isTeacher
                        ? person.fullName?.en || person.fullName?.km || person.staffCode
                        : person.fullNameEn;
                      const personCode = isTeacher ? person.staffCode : person.studentCode;
                      const personSub = isTeacher ? person.position?.en || person.department || '—' : person.gradeLevel || '—';
                      return (
                        <tr key={item._id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <p className="font-bold text-slate-900">{personName}</p>
                            <p className="text-[11px] text-slate-500">
                              {personCode} • {personSub} • {item.sampleCount} sample(s)
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
                              <Lock className="w-3 h-3" />
                              AES-256-GCM
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <p className="text-slate-700 font-medium">{isTeacher ? 'Staff' : item.consentGuardianName || '—'}</p>
                            <p className="text-[10px] text-slate-400">{formatDateTime(item.consentGivenAt)}</p>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleDeleteBiometric(person._id, personName)}
                              disabled={deletingStudentId === person._id}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-semibold disabled:opacity-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Delete Biometric
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= TAB 3: ANALYTICS & ALERTS ================= */}
      {tab === 'analytics' && (
        <div className="space-y-5">
          {loadingAnalytics ? (
            <LoadingSkeleton rows={5} />
          ) : !analytics ? (
            <EmptyState
              title="No analytics data available"
              message="Click refresh to load today's attendance KPIs and alerts."
            />
          ) : (
            <>
              {/* KPI Grid */}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                {[
                  { label: 'Checked In', value: analytics.kpis.presentToday, cls: 'text-emerald-700 bg-emerald-50 border-emerald-200', icon: CheckCircle2 },
                  { label: 'Late', value: analytics.kpis.lateToday, cls: 'text-amber-700 bg-amber-50 border-amber-200', icon: Clock },
                  { label: 'Absent', value: analytics.kpis.absentToday, cls: 'text-rose-700 bg-rose-50 border-rose-200', icon: AlertTriangle },
                  { label: 'Checked Out', value: analytics.kpis.checkedOutToday, cls: 'text-blue-700 bg-blue-50 border-blue-200', icon: LogOut },
                  { label: 'Enrolled Faces', value: analytics.kpis.enrolledCount, cls: 'text-indigo-700 bg-indigo-50 border-indigo-200', icon: ScanFace },
                  { label: 'Unmarked', value: analytics.kpis.unmarkedCount, cls: 'text-slate-700 bg-slate-50 border-slate-200', icon: Users },
                ].map((kpi) => {
                  const Icon = kpi.icon;
                  return (
                    <div key={kpi.label} className={`rounded-2xl border p-4 ${kpi.cls}`}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[11px] font-semibold opacity-80">{kpi.label}</span>
                        <Icon className="w-4 h-4 opacity-80" />
                      </div>
                      <p className="text-2xl font-extrabold">{kpi.value}</p>
                    </div>
                  );
                })}
              </div>

              {/* Action bar + Chart */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">7-Day Attendance Trend ({analytics.date})</h2>
                    <p className="text-[11px] text-slate-500">Combines AI Face, QR + GPS, and Manual Roll Call records</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={loadAnalytics}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Refresh
                    </button>
                    {!isTeacher && (
                      <button
                        type="button"
                        onClick={handleNotifyAbsent}
                        disabled={notifyingAbsent || analytics.kpis.unmarkedCount === 0}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold disabled:opacity-50"
                      >
                        {notifyingAbsent ? <Loader2 className="w-4 h-4 animate-spin" /> : <BellRing className="w-4 h-4" />}
                        Mark Unscanned Absent & Notify Parents ({analytics.kpis.unmarkedCount})
                      </button>
                    )}
                  </div>
                </div>

                {analytics.trend.length === 0 ? (
                  <div className="h-56 flex items-center justify-center text-xs text-slate-400">
                    No attendance records yet for the 7-day trend chart.
                  </div>
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics.trend} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                        <Bar dataKey="present" name="Present" fill="#10b981" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="late" name="Late" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="absent" name="Absent" fill="#e11d48" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              {/* Parent Notification Log (Students only) */}
              {!isTeacher && (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-100">
                  <h2 className="text-sm font-bold text-slate-900">Parent Notification Log</h2>
                  <p className="text-[11px] text-slate-500">
                    Real-time check-in, late arrival, check-out, and absence alerts (auto-sends to Telegram when configured)
                  </p>
                </div>
                {analytics.notifications.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400">
                    No parent notifications logged yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-100">
                        <tr>
                          <th className="px-4 py-3">Time</th>
                          <th className="px-4 py-3">Student</th>
                          <th className="px-4 py-3">Event</th>
                          <th className="px-4 py-3">Channel</th>
                          <th className="px-4 py-3">Recipient</th>
                          <th className="px-4 py-3">Message</th>
                          <th className="px-4 py-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {analytics.notifications.map((n) => {
                          const badge = EVENT_BADGES[n.eventType] || { label: n.eventType, cls: 'bg-slate-100 text-slate-700 border-slate-200' };
                          return (
                            <tr key={n._id} className="hover:bg-slate-50/60">
                              <td className="px-4 py-2.5 whitespace-nowrap text-slate-500">{formatDateTime(n.sentAt || n.createdAt)}</td>
                              <td className="px-4 py-2.5 whitespace-nowrap font-semibold text-slate-900">
                                {n.studentId?.fullNameEn}
                                <span className="block text-[10px] font-normal text-slate-500">{n.studentId?.studentCode}</span>
                              </td>
                              <td className="px-4 py-2.5">
                                <span className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-bold ${badge.cls}`}>
                                  {badge.label}
                                </span>
                              </td>
                              <td className="px-4 py-2.5 uppercase text-[10px] font-semibold text-slate-600">{n.channel}</td>
                              <td className="px-4 py-2.5 whitespace-nowrap text-slate-700">{n.recipient}</td>
                              <td className="px-4 py-2.5 max-w-xs truncate text-slate-600" title={n.message}>
                                {n.message}
                              </td>
                              <td className="px-4 py-2.5">
                                <span
                                  className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    n.status === 'sent'
                                      ? 'bg-emerald-100 text-emerald-700'
                                      : n.status === 'failed'
                                        ? 'bg-rose-100 text-rose-700'
                                        : 'bg-slate-100 text-slate-600'
                                  }`}
                                >
                                  {n.status}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
              )}
            </>
          )}
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title || 'Confirm'}
        message={confirmState?.message || ''}
        confirmText={confirmState?.confirmText || 'Confirm'}
        variant={confirmState?.variant || 'danger'}
        onCancel={() => setConfirmState(null)}
        onConfirm={async () => {
          const fn = confirmState?.action;
          setConfirmState(null);
          if (fn) await fn();
        }}
      />
    </AdminShell>
  );
}
