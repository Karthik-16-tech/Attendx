import { useEffect, useRef, useState } from "react";
import { Camera, UserRoundCheck, AlertTriangle, Clock3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

interface RecognitionEvent {
  id: number;
  student_id: string;
  student_name?: string;
  subject: string;
  day: string;
  slot: string;
  time_marked: string;
  status: string;
  result: string;
  confidence?: number;
  message: string;
}

export function FaceAttendanceWidget() {
  const backendUrl = import.meta.env.VITE_API_URL || "http://localhost:8000";
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const lastSeenEventRef = useRef<number | null>(null);

  const [cameraOn, setCameraOn] = useState(false);
  const [latestEvent, setLatestEvent] = useState<RecognitionEvent | null>(null);
  const [slotText, setSlotText] = useState("Checking active class slot...");
  const { toast } = useToast();

  useEffect(() => {
    let mounted = true;

    const poll = async () => {
      try {
        const [eventRes, slotRes] = await Promise.all([
          fetch(`${backendUrl}/recognition/events?limit=1`),
          fetch(`${backendUrl}/timetable/current`),
        ]);

        if (!mounted) return;

        if (slotRes.ok) {
          const slotData = await slotRes.json();
          if (slotData.active) {
            setSlotText(`${slotData.day} | ${slotData.slot} | ${slotData.subject}`);
          } else {
            setSlotText(`${slotData.day} | No active slot`);
          }
        }

        if (eventRes.ok) {
          const events = (await eventRes.json()) as RecognitionEvent[];
          const event = events?.[0];
          if (!event) return;

          setLatestEvent(event);

          if (lastSeenEventRef.current !== event.id) {
            lastSeenEventRef.current = event.id;

            const success = event.result === "marked";
            toast({
              title: success ? "Attendance Updated" : "Attendance Notice",
              description: `${event.message} | ${event.day} | ${event.slot || "No slot"}`,
              variant: success ? "default" : "destructive",
            });
          }
        }
      } catch {
        // Keep widget resilient even if backend is temporarily down.
      }
    };

    void poll();
    const interval = window.setInterval(() => {
      void poll();
    }, 3000);

    return () => {
      mounted = false;
      window.clearInterval(interval);
    };
  }, [backendUrl, toast]);

  const toggleCamera = async () => {
    if (cameraOn) {
      const stream = videoRef.current?.srcObject as MediaStream | null;
      stream?.getTracks().forEach((track) => track.stop());
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
      setCameraOn(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraOn(true);
    } catch {
      toast({
        title: "Camera access blocked",
        description: "Allow webcam permission to preview camera feed.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="backdrop-blur-xl bg-black/70 border border-white/10 rounded-2xl p-5 shadow-2xl">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-cyan-500/20">
            <Camera className="h-4 w-4 text-cyan-300" />
          </div>
          <h3 className="text-sm font-medium text-gray-300">Face Attendance Live</h3>
        </div>
        <Button onClick={toggleCamera} size="sm" variant="outline" className="border-white/20 bg-white/5">
          {cameraOn ? "Stop Camera" : "Start Camera"}
        </Button>
      </div>

      <div className="rounded-xl border border-white/10 bg-slate-950/80 overflow-hidden mb-4">
        <video ref={videoRef} autoPlay playsInline muted className="w-full h-44 object-cover" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="rounded-xl bg-white/5 border border-white/10 p-3">
          <p className="text-xs text-gray-400 mb-1">Latest Recognized Student</p>
          <p className="text-sm text-white font-semibold flex items-center gap-2">
            <UserRoundCheck className="h-4 w-4 text-emerald-400" />
            {latestEvent?.student_name || latestEvent?.student_id || "Waiting..."}
          </p>
        </div>

        <div className="rounded-xl bg-white/5 border border-white/10 p-3">
          <p className="text-xs text-gray-400 mb-1">Current Session</p>
          <p className="text-sm text-cyan-200 font-medium flex items-center gap-2">
            <Clock3 className="h-4 w-4" />
            {slotText}
          </p>
        </div>
      </div>

      <div className="rounded-xl mt-3 bg-white/5 border border-white/10 p-3">
        <p className="text-xs text-gray-400 mb-1">Attendance Status</p>
        <p className="text-sm text-white flex items-center gap-2">
          {latestEvent?.result === "marked" ? (
            <UserRoundCheck className="h-4 w-4 text-emerald-400" />
          ) : (
            <AlertTriangle className="h-4 w-4 text-amber-300" />
          )}
          {latestEvent?.message || "No recognition events yet"}
        </p>
      </div>
    </div>
  );
}
