import { useEffect, useMemo, useState } from "react";

export default function HemodialysisMachineGUI() {
  const TOTAL_SESSION_MINUTES = 240;

  const [activeScreen, setActiveScreen] = useState("treatment");
  const [status, setStatus] = useState("جاري العلاج");
  const [screenLocked, setScreenLocked] = useState(false);

  const [patientName, setPatientName] = useState("أحمد علي");
  const [patientId, setPatientId] = useState("P-240310-17");
  const [age, setAge] = useState(46);
  const [weight, setWeight] = useState(72);
  const [dryWeight, setDryWeight] = useState(69.5);
  const [accessType, setAccessType] = useState("AV Fistula");
  const [notes, setNotes] = useState("جلسة مستقرة - متابعة روتينية");
  const [sessionId, setSessionId] = useState("HD-240310-A");
  const [treatmentMode, setTreatmentMode] = useState("HD Standard");
  const [dialysateType, setDialysateType] = useState("Bicarbonate");
  const [anticoagulant, setAnticoagulant] = useState("Heparin");

  const [bloodFlow, setBloodFlow] = useState(300);
  const [dialysateFlow, setDialysateFlow] = useState(500);
  const [ufTarget, setUfTarget] = useState(2.5);
  const [ufRemoved, setUfRemoved] = useState(0.95);
  const [remainingMinutes, setRemainingMinutes] = useState(180);
  const [arterialPressure, setArterialPressure] = useState(-180);
  const [venousPressure, setVenousPressure] = useState(145);
  const [tmp, setTmp] = useState(110);
  const [conductivity, setConductivity] = useState(13.8);
  const [temperature, setTemperature] = useState(36.8);
  const [pulse, setPulse] = useState(78);
  const [venousLimit, setVenousLimit] = useState(180);
  const [airDetected, setAirDetected] = useState(false);
  const [bloodLeak, setBloodLeak] = useState(false);
  const [simulationSpeed, setSimulationSpeed] = useState(1);
  const [history, setHistory] = useState(() =>
    Array.from({ length: 30 }, (_, i) => ({
      t: i,
      arterial: -175 + Math.sin(i / 4) * 8,
      venous: 140 + Math.cos(i / 5) * 6,
      tmp: 108 + Math.sin(i / 6) * 4,
    }))
  );

  const controlDisabled = screenLocked;

  useEffect(() => {
    if (status !== "جاري العلاج") return;

    const interval = setInterval(() => {
      const nextArterial = Math.max(-280, Math.min(-80, arterialPressure + (Math.random() * 10 - 5)));
      const nextVenous = Math.max(60, Math.min(260, venousPressure + (Math.random() * 8 - 4)));
      const nextTmp = Math.max(40, Math.min(220, tmp + (Math.random() * 8 - 4)));
      const nextPulse = Math.max(55, Math.min(130, pulse + (Math.random() * 4 - 2)));
      const nextConductivity = Math.max(12.5, Math.min(15.5, conductivity + (Math.random() * 0.08 - 0.04)));
      const nextTemp = Math.max(35.5, Math.min(38.5, temperature + (Math.random() * 0.06 - 0.03)));

      setArterialPressure(nextArterial);
      setVenousPressure(nextVenous);
      setTmp(nextTmp);
      setPulse(nextPulse);
      setConductivity(nextConductivity);
      setTemperature(nextTemp);
      setUfRemoved((v) => Math.min(ufTarget, v + 0.004 * simulationSpeed));
      setRemainingMinutes((v) => Math.max(0, v - (1 / 60) * simulationSpeed));

      setHistory((prev) => {
        const next = [
          ...prev.slice(-29),
          {
            t: prev.length ? prev[prev.length - 1].t + 1 : 0,
            arterial: nextArterial,
            venous: nextVenous,
            tmp: nextTmp,
          },
        ];
        return next;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [status, arterialPressure, venousPressure, tmp, pulse, conductivity, temperature, ufTarget, simulationSpeed]);

  useEffect(() => {
    if (remainingMinutes === 0 && status === "جاري العلاج") {
      setStatus("اكتملت الجلسة");
    }
  }, [remainingMinutes, status]);

  const remainingTime = useMemo(() => {
    const totalSec = Math.floor(remainingMinutes * 60);
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  }, [remainingMinutes]);

  const progress = useMemo(() => {
    return Math.max(0, Math.min(100, ((TOTAL_SESSION_MINUTES - remainingMinutes) / TOTAL_SESSION_MINUTES) * 100));
  }, [remainingMinutes]);

  const ufProgress = useMemo(() => {
    if (!ufTarget) return 0;
    return Math.max(0, Math.min(100, (ufRemoved / ufTarget) * 100));
  }, [ufRemoved, ufTarget]);

  const alarms = useMemo(() => {
    const list = [];
    if (venousPressure > venousLimit) {
      list.push({ level: "خطر", text: `ضغط وريدي مرتفع ${Math.round(venousPressure)} mmHg`, color: "bg-rose-100 text-rose-800 border-rose-200" });
    }
    if (arterialPressure < -220) {
      list.push({ level: "تحذير", text: `انخفاض الضغط الشرياني ${Math.round(arterialPressure)} mmHg`, color: "bg-amber-100 text-amber-800 border-amber-200" });
    }
    if (temperature > 37.5) {
      list.push({ level: "تحذير", text: `ارتفاع درجة الحرارة ${temperature.toFixed(1)}°C`, color: "bg-amber-100 text-amber-800 border-amber-200" });
    }
    if (airDetected) {
      list.push({ level: "خطر", text: "Air Detector Alarm - تم اكتشاف هواء في الخط", color: "bg-fuchsia-100 text-fuchsia-800 border-fuchsia-200" });
    }
    if (bloodLeak) {
      list.push({ level: "خطر", text: "Blood Leak Alarm - تم اكتشاف تسرب دم", color: "bg-red-100 text-red-800 border-red-200" });
    }
    if (list.length === 0) {
      list.push({ level: "مستقر", text: "لا توجد إنذارات", color: "bg-emerald-100 text-emerald-800 border-emerald-200" });
    }
    return list;
  }, [venousPressure, venousLimit, arterialPressure, temperature, airDetected, bloodLeak]);

  const summary = useMemo(() => {
    const elapsed = TOTAL_SESSION_MINUTES - remainingMinutes;
    return {
      duration: `${Math.floor(elapsed / 60)}h ${Math.floor(elapsed % 60)}m`,
      avgArterial: Math.round(history.reduce((a, b) => a + b.arterial, 0) / history.length),
      avgVenous: Math.round(history.reduce((a, b) => a + b.venous, 0) / history.length),
      avgTMP: Math.round(history.reduce((a, b) => a + b.tmp, 0) / history.length),
      totalAlarms: alarms[0]?.level === "مستقر" ? 0 : alarms.length,
    };
  }, [remainingMinutes, history, alarms]);

  const statCards = [
    { label: "معدل تدفق الدم", value: Math.round(bloodFlow), unit: "mL/min" },
    { label: "معدل تدفق الدياليسيت", value: Math.round(dialysateFlow), unit: "mL/min" },
    { label: "الترشيح الفائق", value: ufRemoved.toFixed(2), unit: "L" },
    { label: "الزمن المتبقي", value: remainingTime, unit: "hh:mm" },
  ];

  const vitals = [
    { label: "الضغط الشرياني", value: Math.round(arterialPressure), unit: "mmHg" },
    { label: "الضغط الوريدي", value: Math.round(venousPressure), unit: "mmHg" },
    { label: "TMP", value: Math.round(tmp), unit: "mmHg" },
    { label: "الموصلية", value: conductivity.toFixed(1), unit: "mS/cm" },
    { label: "الحرارة", value: temperature.toFixed(1), unit: "°C" },
    { label: "معدل النبض", value: Math.round(pulse), unit: "bpm" },
  ];

  const quickActions = ["Priming", "Rinse Back", "Bolus", "Disinfection"];

  const setEmergencyStop = () => {
    setStatus("إيقاف طارئ");
    setBloodFlow(0);
    setDialysateFlow(0);
  };

  const setPause = () => setStatus("إيقاف مؤقت");
  const setResume = () => {
    setStatus("جاري العلاج");
    setBloodFlow((v) => (v === 0 ? 300 : v));
    setDialysateFlow((v) => (v === 0 ? 500 : v));
  };

  const resetSession = () => {
    setStatus("جاري العلاج");
    setRemainingMinutes(TOTAL_SESSION_MINUTES);
    setUfRemoved(0);
    setAirDetected(false);
    setBloodLeak(false);
    setBloodFlow(300);
    setDialysateFlow(500);
    setHistory(Array.from({ length: 30 }, (_, i) => ({
      t: i,
      arterial: -175 + Math.sin(i / 4) * 8,
      venous: 140 + Math.cos(i / 5) * 6,
      tmp: 108 + Math.sin(i / 6) * 4,
    })));
  };

  const renderGraph = () => {
    const width = 420;
    const height = 180;
    const pad = 16;
    const xs = history.map((_, i) => pad + (i * (width - pad * 2)) / Math.max(1, history.length - 1));
    const mapY = (val, min, max) => height - pad - ((val - min) / (max - min)) * (height - pad * 2);
    const buildPath = (key, min, max) =>
      history.map((p, i) => `${i === 0 ? "M" : "L"}${xs[i]} ${mapY(p[key], min, max)}`).join(" ");

    return (
      <svg viewBox={`0 0 ${width} ${height}`} className="h-full w-full">
        {[40, 80, 120, 160].map((y) => (
          <line key={y} x1="0" y1={y} x2={width} y2={y} className="text-slate-200" stroke="currentColor" />
        ))}
        <path d={buildPath("arterial", -300, 0)} fill="none" stroke="currentColor" strokeWidth="3" className="text-sky-600" />
        <path d={buildPath("venous", 0, 300)} fill="none" stroke="currentColor" strokeWidth="3" className="text-rose-500" />
        <path d={buildPath("tmp", 0, 250)} fill="none" stroke="currentColor" strokeWidth="3" className="text-amber-500" />
      </svg>
    );
  };

  return (
    <div dir="rtl" className="min-h-screen bg-slate-100 p-6 text-slate-900">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 rounded-3xl bg-white p-6 shadow-sm xl:flex-row xl:items-center xl:justify-between">
          <div>
            <div className="text-sm text-slate-500">واجهة تشغيل جهاز الغسيل الكلوي</div>
            <h1 className="mt-1 text-3xl font-bold">Hemodialysis Control Panel</h1>
            <div className="mt-2 flex flex-wrap gap-2 text-sm text-slate-600">
              <span className="rounded-full bg-slate-100 px-3 py-1">المريض: {patientName}</span>
              <span className="rounded-full bg-slate-100 px-3 py-1">ID: {patientId}</span>
              <span className="rounded-full bg-slate-100 px-3 py-1">الجلسة: {sessionId}</span>
              <span className={`rounded-full px-3 py-1 ${status === "جاري العلاج" ? "bg-emerald-100 text-emerald-700" : status === "إيقاف طارئ" ? "bg-rose-100 text-rose-700" : status === "اكتملت الجلسة" ? "bg-sky-100 text-sky-700" : "bg-amber-100 text-amber-700"}`}>
                الحالة: {status}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 text-sm">
            {[
              ["treatment", "شاشة العلاج"],
              ["patient", "إعدادات المريض"],
              ["reports", "تقارير الجلسة"],
            ].map(([key, label]) => (
              <button key={key} onClick={() => setActiveScreen(key)} className={`rounded-2xl px-4 py-2 font-semibold ${activeScreen === key ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"}`}>
                {label}
              </button>
            ))}
          </div>
        </div>

        {activeScreen === "treatment" && (
          <div className="grid gap-6 xl:grid-cols-3">
            <div className="xl:col-span-2 space-y-6">
              <div className="flex flex-col gap-4 rounded-3xl bg-white p-6 shadow-sm md:flex-row md:items-center md:justify-between">
                <div className="grid grid-cols-2 gap-3 md:w-[360px]">
                  <button disabled={controlDisabled} onClick={setResume} className="rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">بدء / استئناف</button>
                  <button disabled={controlDisabled} onClick={setPause} className="rounded-2xl bg-amber-500 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">إيقاف مؤقت</button>
                  <button disabled={controlDisabled} onClick={setEmergencyStop} className="rounded-2xl bg-rose-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">إيقاف طارئ</button>
                  <button onClick={() => setScreenLocked((v) => !v)} className="rounded-2xl bg-slate-800 px-4 py-3 text-sm font-semibold text-white">{screenLocked ? "فتح الشاشة" : "قفل الشاشة"}</button>
                </div>
                <div className="grid grid-cols-2 gap-3 md:w-[360px]">
                  <button disabled={controlDisabled} onClick={() => setAirDetected((v) => !v)} className="rounded-2xl bg-fuchsia-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{airDetected ? "إلغاء Air Alarm" : "تشغيل Air Alarm"}</button>
                  <button disabled={controlDisabled} onClick={() => setBloodLeak((v) => !v)} className="rounded-2xl bg-red-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{bloodLeak ? "إلغاء Blood Leak" : "تشغيل Blood Leak"}</button>
                  <button disabled={controlDisabled} onClick={resetSession} className="rounded-2xl bg-sky-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">بدء جلسة 4 ساعات</button>
                  <div className="rounded-2xl bg-slate-100 px-4 py-3 text-sm font-semibold text-slate-700">سرعة المحاكاة: x{simulationSpeed}</div>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {statCards.map((card) => (
                  <div key={card.label} className="rounded-3xl bg-white p-5 shadow-sm">
                    <div className="text-sm text-slate-500">{card.label}</div>
                    <div className="mt-3 flex items-end gap-2">
                      <div className="text-3xl font-bold">{card.value}</div>
                      <div className="pb-1 text-sm text-slate-500">{card.unit}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-3xl bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-bold">المراقبة اللحظية</h2>
                    <p className="text-sm text-slate-500">القيم الحيوية وضغوط الدائرة خارج الجسم</p>
                  </div>
                  <div className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-600">تحديث كل ثانية</div>
                </div>
                <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {vitals.map((item) => (
                    <div key={item.label} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                      <div className="text-sm text-slate-500">{item.label}</div>
                      <div className="mt-2 flex items-end gap-2">
                        <span className="text-2xl font-bold">{item.value}</span>
                        <span className="pb-1 text-xs text-slate-500">{item.unit}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid gap-6 xl:grid-cols-2">
                <div className="rounded-3xl bg-white p-6 shadow-sm">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold">📈 Graph حي للضغط</h2>
                    <span className="text-sm text-slate-500">آخر 30 ثانية</span>
                  </div>
                  <div className="mt-5 h-56 rounded-2xl bg-slate-50 p-4">{renderGraph()}</div>
                  <div className="mt-3 flex flex-wrap gap-4 text-sm text-slate-600">
                    <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-sky-600"></span>ضغط شرياني</span>
                    <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-rose-500"></span>ضغط وريدي</span>
                    <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-amber-500"></span>TMP</span>
                  </div>
                </div>

                <div className="rounded-3xl bg-white p-6 shadow-sm">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold">تقدم الجلسة</h2>
                    <span className="text-sm text-slate-500">جلسة كاملة 4 ساعات</span>
                  </div>
                  <div className="mt-6">
                    <div className="h-4 overflow-hidden rounded-full bg-slate-200">
                      <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${progress}%` }}></div>
                    </div>
                  </div>
                  <div className="mt-3 text-sm text-slate-500">اكتمال الجلسة: {progress.toFixed(1)}%</div>
                  <div className="mt-6">
                    <div className="h-4 overflow-hidden rounded-full bg-slate-200">
                      <div className="h-full rounded-full bg-sky-500 transition-all" style={{ width: `${ufProgress}%` }}></div>
                    </div>
                  </div>
                  <div className="mt-3 text-sm text-slate-500">تحقق UF: {ufProgress.toFixed(1)}%</div>
                  <div className="mt-6 grid grid-cols-2 gap-4 text-sm">
                    <div className="rounded-2xl bg-slate-50 p-4"><div className="text-slate-500">الهدف UF</div><div className="mt-1 text-2xl font-bold">{ufTarget.toFixed(1)} L</div></div>
                    <div className="rounded-2xl bg-slate-50 p-4"><div className="text-slate-500">المتحقق</div><div className="mt-1 text-2xl font-bold">{ufRemoved.toFixed(2)} L</div></div>
                    <div className="rounded-2xl bg-slate-50 p-4"><div className="text-slate-500">نمط العلاج</div><div className="mt-1 text-xl font-bold">{treatmentMode}</div></div>
                    <div className="rounded-2xl bg-slate-50 p-4"><div className="text-slate-500">المضاد</div><div className="mt-1 text-xl font-bold">{anticoagulant}</div></div>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="rounded-3xl bg-white p-6 shadow-sm">
                <h2 className="text-xl font-bold">لوحة التحكم</h2>
                <div className="mt-4 space-y-4 text-sm">
                  <div>
                    <label className="mb-1 block text-slate-600">اسم المريض</label>
                    <input disabled={controlDisabled} value={patientName} onChange={(e) => setPatientName(e.target.value)} className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none disabled:opacity-50" />
                  </div>
                  <div>
                    <label className="mb-1 block text-slate-600">رقم الجلسة</label>
                    <input disabled={controlDisabled} value={sessionId} onChange={(e) => setSessionId(e.target.value)} className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none disabled:opacity-50" />
                  </div>
                  <div>
                    <label className="mb-1 block text-slate-600">السرعة الزمنية للمحاكاة</label>
                    <select disabled={controlDisabled} value={simulationSpeed} onChange={(e) => setSimulationSpeed(Number(e.target.value))} className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none disabled:opacity-50">
                      <option value={1}>x1</option>
                      <option value={5}>x5</option>
                      <option value={10}>x10</option>
                      <option value={30}>x30</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-slate-600">نمط العلاج</label>
                    <select disabled={controlDisabled} value={treatmentMode} onChange={(e) => setTreatmentMode(e.target.value)} className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none disabled:opacity-50">
                      <option>HD Standard</option>
                      <option>High Flux HD</option>
                      <option>Low Flux HD</option>
                      <option>Online HDF</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-slate-600">محلول الدياليسيت</label>
                    <select disabled={controlDisabled} value={dialysateType} onChange={(e) => setDialysateType(e.target.value)} className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none disabled:opacity-50">
                      <option>Bicarbonate</option>
                      <option>Acetate</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-slate-600">مضاد التخثر</label>
                    <select disabled={controlDisabled} value={anticoagulant} onChange={(e) => setAnticoagulant(e.target.value)} className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none disabled:opacity-50">
                      <option>Heparin</option>
                      <option>Saline Flush</option>
                      <option>None</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="rounded-3xl bg-white p-6 shadow-sm">
                <h2 className="text-xl font-bold">ضبط القيم</h2>
                <div className="mt-4 space-y-4 text-sm">
                  {[
                    ["Blood Flow", bloodFlow, setBloodFlow, 0, 500, "mL/min"],
                    ["Dialysate Flow", dialysateFlow, setDialysateFlow, 0, 800, "mL/min"],
                    ["UF Target", ufTarget, setUfTarget, 0, 5, "L", 0.1],
                    ["UF Removed", ufRemoved, setUfRemoved, 0, 5, "L", 0.05],
                    ["Arterial Pressure", arterialPressure, setArterialPressure, -300, 0, "mmHg"],
                    ["Venous Pressure", venousPressure, setVenousPressure, 0, 300, "mmHg"],
                    ["TMP", tmp, setTmp, 0, 250, "mmHg"],
                    ["Conductivity", conductivity, setConductivity, 12, 16, "mS/cm", 0.1],
                    ["Temperature", temperature, setTemperature, 35, 39, "°C", 0.1],
                    ["Pulse", pulse, setPulse, 0, 180, "bpm"],
                    ["Venous Limit", venousLimit, setVenousLimit, 100, 250, "mmHg"],
                  ].map(([label, value, setter, min, max, unit, step]) => (
                    <div key={label}>
                      <div className="mb-1 flex items-center justify-between">
                        <label className="text-slate-600">{label}</label>
                        <span className="font-semibold">{Number(value).toFixed(step ? (String(step).split(".")[1] || "").length : 0)} {unit}</span>
                      </div>
                      <input disabled={controlDisabled} type="range" min={min} max={max} step={step || 1} value={value} onChange={(e) => setter(Number(e.target.value))} className="w-full disabled:opacity-50" />
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-3xl bg-white p-6 shadow-sm">
                <h2 className="text-xl font-bold">الإنذارات والتنبيهات</h2>
                <div className="mt-4 space-y-3">
                  {alarms.map((alarm, index) => (
                    <div key={index} className={`rounded-2xl border p-4 ${alarm.color}`}>
                      <div className="text-xs font-semibold">{alarm.level}</div>
                      <div className="mt-1 text-sm">{alarm.text}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-3xl bg-slate-900 p-6 text-white shadow-sm">
                <h2 className="text-xl font-bold">إجراءات سريعة</h2>
                <div className="mt-4 grid gap-3">
                  {quickActions.map((action) => (
                    <button key={action} disabled={controlDisabled} className="rounded-2xl bg-white/10 px-4 py-3 text-right transition hover:bg-white/20 disabled:opacity-50">
                      {action}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeScreen === "patient" && (
          <div className="grid gap-6 xl:grid-cols-2">
            <div className="rounded-3xl bg-white p-6 shadow-sm">
              <h2 className="text-2xl font-bold">⚙️ شاشة إعدادات المريض</h2>
              <div className="mt-6 grid gap-4 md:grid-cols-2 text-sm">
                <div><label className="mb-1 block text-slate-600">اسم المريض</label><input value={patientName} onChange={(e) => setPatientName(e.target.value)} className="w-full rounded-2xl border border-slate-200 px-4 py-3" /></div>
                <div><label className="mb-1 block text-slate-600">Patient ID</label><input value={patientId} onChange={(e) => setPatientId(e.target.value)} className="w-full rounded-2xl border border-slate-200 px-4 py-3" /></div>
                <div><label className="mb-1 block text-slate-600">العمر</label><input type="number" value={age} onChange={(e) => setAge(Number(e.target.value))} className="w-full rounded-2xl border border-slate-200 px-4 py-3" /></div>
                <div><label className="mb-1 block text-slate-600">الوزن الحالي</label><input type="number" value={weight} onChange={(e) => setWeight(Number(e.target.value))} className="w-full rounded-2xl border border-slate-200 px-4 py-3" /></div>
                <div><label className="mb-1 block text-slate-600">الوزن الجاف</label><input type="number" value={dryWeight} onChange={(e) => setDryWeight(Number(e.target.value))} className="w-full rounded-2xl border border-slate-200 px-4 py-3" /></div>
                <div><label className="mb-1 block text-slate-600">نوع الـ Access</label><select value={accessType} onChange={(e) => setAccessType(e.target.value)} className="w-full rounded-2xl border border-slate-200 px-4 py-3"><option>AV Fistula</option><option>Central Venous Catheter</option><option>AV Graft</option></select></div>
                <div className="md:col-span-2"><label className="mb-1 block text-slate-600">ملاحظات</label><textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={5} className="w-full rounded-2xl border border-slate-200 px-4 py-3"></textarea></div>
              </div>
            </div>
            <div className="rounded-3xl bg-white p-6 shadow-sm">
              <h2 className="text-2xl font-bold">ملخص المريض</h2>
              <div className="mt-6 space-y-4 text-sm">
                {[
                  ["الاسم", patientName],
                  ["المعرف", patientId],
                  ["العمر", `${age} سنة`],
                  ["الوزن", `${weight} kg`],
                  ["الوزن الجاف", `${dryWeight} kg`],
                  ["الـ Access", accessType],
                  ["UF مقترح", `${Math.max(0, weight - dryWeight).toFixed(1)} L تقريبًا`],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-4"><span className="text-slate-500">{label}</span><span className="font-semibold">{value}</span></div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeScreen === "reports" && (
          <div className="grid gap-6 xl:grid-cols-3">
            <div className="xl:col-span-2 rounded-3xl bg-white p-6 shadow-sm">
              <h2 className="text-2xl font-bold">📊 شاشة تقارير الجلسة</h2>
              <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4 text-sm">
                {[
                  ["مدة الجلسة المنقضية", summary.duration],
                  ["متوسط الضغط الشرياني", `${summary.avgArterial} mmHg`],
                  ["متوسط الضغط الوريدي", `${summary.avgVenous} mmHg`],
                  ["متوسط TMP", `${summary.avgTMP} mmHg`],
                  ["الحالة الحالية", status],
                  ["إجمالي UF", `${ufRemoved.toFixed(2)} L`],
                  ["عدد الإنذارات", String(summary.totalAlarms)],
                  ["معدل النبض الحالي", `${Math.round(pulse)} bpm`],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-2xl bg-slate-50 p-4"><div className="text-slate-500">{label}</div><div className="mt-2 text-2xl font-bold">{value}</div></div>
                ))}
              </div>
              <div className="mt-6 rounded-3xl border border-slate-200 bg-slate-50 p-4">
                <h3 className="text-lg font-bold">ملخص سريري</h3>
                <p className="mt-2 text-sm leading-7 text-slate-600">
                  المريض {patientName} خضع لجلسة {treatmentMode} باستخدام {dialysateType} و{anticoagulant}. تم سحب {ufRemoved.toFixed(2)} لتر حتى الآن من الهدف الكلي {ufTarget.toFixed(1)} لتر. حالة الوصول الوعائي: {accessType}. الملاحظات: {notes}.
                </p>
              </div>
            </div>
            <div className="space-y-6">
              <div className="rounded-3xl bg-white p-6 shadow-sm">
                <h2 className="text-xl font-bold">الحالة الحالية</h2>
                <div className="mt-4 space-y-3 text-sm">
                  {alarms.map((alarm, idx) => (
                    <div key={idx} className={`rounded-2xl border p-4 ${alarm.color}`}>
                      <div className="text-xs font-semibold">{alarm.level}</div>
                      <div className="mt-1">{alarm.text}</div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-3xl bg-slate-900 p-6 text-white shadow-sm">
                <h2 className="text-xl font-bold">مؤشرات نهائية</h2>
                <div className="mt-4 space-y-4 text-sm">
                  <div className="flex items-center justify-between"><span className="text-white/70">الوقت المتبقي</span><span className="font-semibold">{remainingTime}</span></div>
                  <div className="flex items-center justify-between"><span className="text-white/70">اكتمال الجلسة</span><span className="font-semibold">{progress.toFixed(1)}%</span></div>
                  <div className="flex items-center justify-between"><span className="text-white/70">اكتمال UF</span><span className="font-semibold">{ufProgress.toFixed(1)}%</span></div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
