"use client";

import Image from "next/image";
import {
  ArrowLeftIcon,
  BellIcon,
  CalendarDotsIcon,
  CheckCircleIcon,
  CheckIcon,
  CloudSunIcon,
  HouseIcon,
  LeafIcon,
  MapPinIcon,
  PlantIcon,
  PlusIcon,
  ShieldWarningIcon,
  SprayBottleIcon,
  SunIcon,
  WindIcon,
} from "@phosphor-icons/react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";

import { Button } from "@/components/ui/button";
import { Field, controlClass } from "@/components/ui/field";
import { Panel } from "@/components/ui/panel";
import {
  parseDemoSeed,
  type BookingStatus,
  type DemoAccount,
  type DemoBooking,
  type DemoFarm,
  type DemoReport,
  type DemoState,
  type Finding,
} from "@/modules/smart-crop-doctor-demo/demo-model";
import { loadDemoState, saveDemoState } from "@/modules/smart-crop-doctor-demo/demo-storage";
import { createId } from "@/modules/smart-crop-doctor-demo/id";

type Screen =
  | "login"
  | "otp"
  | "onboarding"
  | "home"
  | "survey"
  | "spray"
  | "bookings"
  | "booking"
  | "report"
  | "notifications";

const LOCATION_DISTRICTS: Record<string, string[]> = {
  "Andhra Pradesh": [
    "Anantapur",
    "Chittoor",
    "East Godavari",
    "Guntur",
    "Krishna",
    "Kurnool",
    "Nellore",
    "Prakasam",
    "Srikakulam",
    "Visakhapatnam",
    "Vizianagaram",
    "West Godavari",
  ],
  Telangana: [
    "Adilabad",
    "Hyderabad",
    "Karimnagar",
    "Khammam",
    "Mahbubnagar",
    "Medak",
    "Nalgonda",
    "Nizamabad",
    "Ranga Reddy",
    "Warangal",
  ],
};

const SPLASH_MIN_DURATION_MS = 2000;
const SPLASH_FADE_OUT_MS = 450;

type BookingTab = "Upcoming" | "Completed" | "Cancelled";

const SCAN_OPTIONS = [
  {
    name: "Crop Health Scan",
    description: "See crop vigour and areas that may need a closer look.",
    best: "Any stage · every 2–3 weeks",
  },
  {
    name: "Nutrient Scan",
    description: "Compare leaf-colour zones and possible nitrogen needs.",
    best: "Vegetative stage",
  },
  {
    name: "Pest & Disease Scan",
    description: "Look for early patterns that may need checking in the field.",
    best: "From 3 weeks after transplanting",
  },
  {
    name: "Plant Stand Scan",
    description: "Estimate crop gaps and missing plants or hills.",
    best: "2–4 weeks after transplanting",
  },
  {
    name: "Water Stress Scan",
    description: "Compare wet and dry areas; thermal sensor availability must be confirmed.",
    best: "Any stage",
  },
];

const BOOKING_FLOW: Record<DemoBooking["service"], BookingStatus[]> = {
  survey: ["booked", "confirmed", "pilot_on_way", "in_progress", "processing", "report_ready"],
  spray: ["booked", "confirmed", "pilot_on_way", "in_progress", "completed"],
};

const STATUS_LABELS: Record<BookingStatus, string> = {
  booked: "Booked",
  confirmed: "Confirmed",
  pilot_on_way: "Pilot on the way",
  in_progress: "In progress",
  processing: "Processing data",
  report_ready: "Report ready",
  completed: "Completed",
  cancelled: "Cancelled",
};

const SCAN_PRICE_PER_ACRE = 500;
const SPRAY_PRICE_PER_ACRE = 750;
const DEMO_STORAGE_URL = "/content/smart-crop-doctor/seed.md";

function localDateOffset(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function todayTimestamp(): string {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hour = String(date.getHours()).padStart(2, "0");
  const minute = String(date.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day} ${hour}:${minute}`;
}

function formatDate(value: string): string {
  const date = new Date(`${value.slice(0, 10)}T12:00:00`);
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatRupees(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

function statusTone(status: BookingStatus): string {
  if (status === "report_ready" || status === "completed") {
    return "bg-leaf-soft text-leaf-ink";
  }
  if (status === "cancelled") {
    return "bg-clay-soft text-clay";
  }
  return "bg-sun-soft text-sun-ink";
}

function statusLabel(status: BookingStatus, service?: DemoBooking["service"]): string {
  if (status === "in_progress" && service === "survey") return "Survey in progress";
  if (status === "in_progress" && service === "spray") return "Spraying in progress";
  return STATUS_LABELS[status];
}

function severityTone(severity: Finding["severity"]): string {
  if (severity === "Act now") return "bg-clay-soft text-clay";
  if (severity === "Keep watching") return "bg-sun-soft text-sun-ink";
  return "bg-sky-soft text-sky";
}

function latestReport(state: DemoState, farm: DemoFarm | undefined): DemoReport | undefined {
  return farm?.reportId ? state.reports.find((report) => report.id === farm.reportId) : undefined;
}

function todayDate(): string {
  return localDateOffset(0);
}

function makeBookingId(bookings: DemoBooking[]): string {
  const largest = bookings.reduce((max, booking) => {
    const number = Number(booking.id.split("-").at(-1));
    return Number.isFinite(number) ? Math.max(max, number) : max;
  }, 2400);
  return `SCD-${largest + 1}`;
}

function markNotificationRead(state: DemoState, notificationId: string): DemoState {
  return {
    ...state,
    notifications: state.notifications.map((notification) =>
      notification.id === notificationId ? { ...notification, read: true } : notification
    ),
  };
}

function advanceBooking(state: DemoState, bookingId: string): DemoState {
  const booking = state.bookings.find((item) => item.id === bookingId);
  if (!booking || booking.status === "cancelled") return state;

  const flow = BOOKING_FLOW[booking.service];
  const nextStatus = flow[flow.indexOf(booking.status) + 1];
  if (!nextStatus) return state;

  const timestamp = todayTimestamp();
  const updatedBooking: DemoBooking = {
    ...booking,
    status: nextStatus,
    pilot: booking.pilot || "Anil Kumar",
    timeline: [...booking.timeline, { status: nextStatus, at: timestamp }],
  };
  let nextState: DemoState = {
    ...state,
    bookings: state.bookings.map((item) => (item.id === bookingId ? updatedBooking : item)),
  };

  if (nextStatus === "report_ready") {
    const farm = nextState.farms.find((item) => item.id === booking.farmId);
    if (farm) {
      let reportId = farm.reportId;
      if (!reportId) {
        const templateFarm = nextState.farms.find(
          (item) => item.crop === farm.crop && item.reportId
        );
        const template = latestReport(nextState, templateFarm);
        if (template) {
          reportId = `report-${farm.id}-${booking.id}`;
          nextState = {
            ...nextState,
            reports: [
              ...nextState.reports,
              { ...template, id: reportId, farmId: farm.id, scanDate: timestamp.slice(0, 10) },
            ],
            farms: nextState.farms.map((item) =>
              item.id === farm.id ? { ...item, reportId } : item
            ),
          };
        }
      }

      const notificationId = `notice-${createId()}`;
      const alertId = `alert-${createId()}`;
      nextState = {
        ...nextState,
        notifications: [
          {
            id: notificationId,
            farmId: farm.id,
            title: `Your ${farm.crop.toLowerCase()} scan report is ready`,
            body: `The report for ${farm.name} is ready to view.`,
            bookingId,
            read: false,
            date: timestamp.slice(0, 10),
          },
          ...nextState.notifications,
        ],
        alerts: [
          {
            id: alertId,
            farmId: farm.id,
            title: `${farm.crop} scan report is ready`,
            body: "Open the latest report to see the findings and suggested field checks.",
            action: "report",
            active: true,
          },
          ...nextState.alerts,
        ],
      };
    }
  } else {
    const farm = nextState.farms.find((item) => item.id === booking.farmId);
    if (farm) {
      nextState = {
        ...nextState,
        notifications: [
          {
            id: `notice-${createId()}`,
            farmId: farm.id,
            title: `${booking.service === "survey" ? "Survey" : "Spray"} ${statusLabel(nextStatus, booking.service).toLowerCase()}`,
            body: `${farm.name} · ${statusLabel(nextStatus, booking.service)}`,
            bookingId,
            read: false,
            date: timestamp.slice(0, 10),
          },
          ...nextState.notifications,
        ],
      };
    }
  }

  return nextState;
}

function SectionTitle({
  eyebrow,
  title,
  children,
}: {
  eyebrow?: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-5">
      {eyebrow ? (
        <p className="mb-1 text-xs font-bold uppercase tracking-[0.12em] text-brand">{eyebrow}</p>
      ) : null}
      <div className="flex items-start justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">{title}</h1>
        {children}
      </div>
    </div>
  );
}

function StatusBadge({
  status,
  service,
}: {
  status: BookingStatus;
  service?: DemoBooking["service"];
}) {
  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${statusTone(status)}`}>
      {statusLabel(status, service)}
    </span>
  );
}

export function DemoExperience() {
  const [state, setState] = useState<DemoState | null>(null);
  const [screen, setScreen] = useState<Screen>("login");
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [loadError, setLoadError] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [activeFarmId, setActiveFarmId] = useState("");
  const [activeBookingId, setActiveBookingId] = useState("");
  const [bookingTab, setBookingTab] = useState<BookingTab>("Upcoming");
  const [selectedZoneFindingId, setSelectedZoneFindingId] = useState("");
  const [showDemoControls, setShowDemoControls] = useState(false);
  const [ready, setReady] = useState(false);
  const [splashVisible, setSplashVisible] = useState(true);
  const [splashExiting, setSplashExiting] = useState(false);
  const [additionalFarm, setAdditionalFarm] = useState(false);
  const [phoneForSignup, setPhoneForSignup] = useState("");
  const logoPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const splashStartedAt = useRef(0);

  useEffect(() => {
    if (
      process.env.NODE_ENV !== "production" ||
      !window.isSecureContext ||
      !("serviceWorker" in navigator)
    ) {
      return;
    }

    navigator.serviceWorker
      .register("/smart-crop-doctor-sw.js", { scope: "/en/farmer" })
      .catch((reason: unknown) => {
        console.error("Smart Crop Doctor service worker registration failed.", reason);
      });
  }, []);

  useEffect(() => {
    splashStartedAt.current = performance.now();
    let active = true;
    fetch(DEMO_STORAGE_URL)
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`Could not load farm information (${response.status}).`);
        }
        return response.text();
      })
      .then((markdown) => {
        const loadedSeed = parseDemoSeed(markdown);
        if (!active) return;
        try {
          const loadedState = loadDemoState(window.localStorage, loadedSeed);
          setState(loadedState);
          if (loadedState.currentAccountId) {
            const savedAccount = loadedState.accounts.find(
              (item) => item.id === loadedState.currentAccountId
            );
            if (savedAccount) {
              setActiveFarmId(savedAccount.farmIds[0] ?? "");
              setScreen("home");
            }
          }
        } catch (reason) {
          setLoadError(
            reason instanceof Error ? reason.message : "Could not load saved information."
          );
        }
        setReady(true);
      })
      .catch((reason: unknown) => {
        if (active) {
          setLoadError(
            reason instanceof Error ? reason.message : "Could not load farm information."
          );
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(
    () => () => {
      if (logoPressTimer.current) clearTimeout(logoPressTimer.current);
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    []
  );

  useEffect(() => {
    if (!ready || !state) return;

    const remainingDuration = Math.max(
      0,
      SPLASH_MIN_DURATION_MS - (performance.now() - splashStartedAt.current)
    );
    const fadeOutTimer = setTimeout(() => setSplashExiting(true), remainingDuration);
    const hideTimer = setTimeout(
      () => setSplashVisible(false),
      remainingDuration + SPLASH_FADE_OUT_MS
    );

    return () => {
      clearTimeout(fadeOutTimer);
      clearTimeout(hideTimer);
    };
  }, [ready, state]);

  const account = useMemo(
    () => state?.accounts.find((item) => item.id === state.currentAccountId),
    [state]
  );
  const ownFarms = useMemo(
    () => (state && account ? state.farms.filter((farm) => farm.ownerId === account.id) : []),
    [state, account]
  );
  const activeFarm = ownFarms.find((farm) => farm.id === activeFarmId) ?? ownFarms[0];
  const unreadCount = state?.notifications.filter((item) => !item.read).length ?? 0;
  const visibleBookings =
    state?.bookings.filter((booking) => ownFarms.some((farm) => farm.id === booking.farmId)) ?? [];

  const updateState = useCallback(
    (update: (current: DemoState) => DemoState) => {
      if (!state) return;
      const nextState = update(state);
      try {
        saveDemoState(window.localStorage, nextState);
        setLoadError("");
      } catch (reason) {
        setLoadError(reason instanceof Error ? reason.message : "Could not save your changes.");
      }
      setState(nextState);
    },
    [state]
  );

  function showToast(message: string): void {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 3200);
  }

  function beginOtp(enteredPhone: string): void {
    setError("");
    setPhoneForSignup(enteredPhone);
    setOtp("");
    setScreen("otp");
  }

  function verifyOtp(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (!/^\d{6}$/.test(otp)) {
      setError("Enter a valid 6-digit code.");
      return;
    }
    if (!state) return;

    const selectedAccount = state.accounts.find((item) => item.phone === phoneForSignup);
    if (selectedAccount) {
      updateState((current) => ({ ...current, currentAccountId: selectedAccount.id }));
      setActiveFarmId(selectedAccount.farmIds[0] ?? "");
      setScreen("home");
    } else {
      setScreen("onboarding");
    }
    setError("");
  }

  function createAccount(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (!state) return;
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") ?? "").trim();
    const village = String(formData.get("village") ?? "").trim();
    const district = String(formData.get("district") ?? "").trim();
    const selectedState = String(formData.get("state") ?? "").trim();
    const location = [village, district, selectedState].filter(Boolean).join(", ");
    const farmName = String(formData.get("farmName") ?? "").trim();
    const crop = String(formData.get("crop") ?? "Chilli");
    const area = Number(formData.get("area"));
    const secondFarmName = String(formData.get("farmName2") ?? "").trim();
    const secondCrop = String(formData.get("crop2") ?? "Paddy");
    const secondArea = Number(formData.get("area2"));
    const existingAccount = state.accounts.find((item) => item.id === state.currentAccountId);

    if (
      !name ||
      !village ||
      !district ||
      !selectedState ||
      !farmName ||
      !Number.isFinite(area) ||
      area <= 0
    ) {
      setError("Enter your name, village, state, district, farm name and a valid farm area.");
      return;
    }
    if (additionalFarm && (!secondFarmName || !Number.isFinite(secondArea) || secondArea <= 0)) {
      setError("Enter a name and a valid area for your second farm.");
      return;
    }

    const accountId = existingAccount?.id ?? `farmer-${createId()}`;
    const farmId = `farm-${createId()}`;
    const newAccount: DemoAccount = {
      ...existingAccount,
      id: accountId,
      name,
      phone: existingAccount?.phone ?? phoneForSignup,
      location,
      farmIds: [...(existingAccount?.farmIds ?? []), farmId],
    };
    const newFarm: DemoFarm = {
      id: farmId,
      ownerId: accountId,
      name: farmName,
      crop,
      areaAcres: area,
      location,
    };
    const secondNewFarm: DemoFarm | null = additionalFarm
      ? {
          id: `farm-${createId()}`,
          ownerId: accountId,
          name: secondFarmName,
          crop: secondCrop,
          areaAcres: secondArea,
          location,
        }
      : null;
    const updatedAccount = secondNewFarm
      ? { ...newAccount, farmIds: [...newAccount.farmIds, secondNewFarm.id] }
      : newAccount;

    updateState((current) => ({
      ...current,
      accounts: existingAccount
        ? current.accounts.map((item) => (item.id === existingAccount.id ? updatedAccount : item))
        : [...current.accounts, updatedAccount],
      farms: [...current.farms, newFarm, ...(secondNewFarm ? [secondNewFarm] : [])],
      currentAccountId: accountId,
    }));
    setActiveFarmId(farmId);
    setError("");
    setScreen("home");
  }

  function createBooking(
    event: FormEvent<HTMLFormElement>,
    service: "survey" | "spray",
    farm: DemoFarm,
    scanTypes: string[],
    purpose: string,
    areaAcres: number,
    product: string,
    note: string
  ): void {
    event.preventDefault();
    if (!state) return;
    const formData = new FormData(event.currentTarget);
    const date = String(formData.get("date") ?? "");
    const slot = String(formData.get("slot") ?? "");
    if (!date || date < todayDate() || !slot) {
      setError("Choose a valid future date and a time slot.");
      return;
    }
    if (service === "survey" && scanTypes.length === 0) {
      setError("Choose at least one scan type.");
      return;
    }

    const id = makeBookingId(state.bookings);
    const booking: DemoBooking = {
      id,
      farmId: farm.id,
      service,
      status: "booked",
      date,
      slot,
      scanTypes,
      purpose,
      areaAcres,
      price: Math.round(
        areaAcres * (service === "survey" ? SCAN_PRICE_PER_ACRE : SPRAY_PRICE_PER_ACRE)
      ),
      product,
      note,
      pilot: "",
      timeline: [{ status: "booked", at: todayTimestamp() }],
    };
    const notification = {
      id: `notice-${createId()}`,
      farmId: farm.id,
      title: `${service === "survey" ? "Survey" : "Spray"} booking received`,
      body: `${farm.name} · ${formatDate(date)} · ${slot}`,
      bookingId: id,
      read: false,
      date: todayDate(),
    };
    updateState((current) => ({
      ...current,
      bookings: [booking, ...current.bookings],
      notifications: [notification, ...current.notifications],
    }));
    setActiveBookingId(id);
    setActiveFarmId(farm.id);
    setError("");
    setScreen("booking");
  }

  function dismissAlert(alertId: string): void {
    updateState((current) => ({
      ...current,
      alerts: current.alerts.map((alert) =>
        alert.id === alertId ? { ...alert, active: false } : alert
      ),
    }));
  }

  function openNotification(notificationId: string, bookingId?: string): void {
    updateState((current) => markNotificationRead(current, notificationId));
    if (bookingId) {
      setActiveBookingId(bookingId);
      setScreen("booking");
    } else {
      setScreen("home");
    }
  }

  function openReport(farm: DemoFarm): void {
    setActiveFarmId(farm.id);
    setScreen("report");
  }

  function startLogoPress(): void {
    if (logoPressTimer.current) clearTimeout(logoPressTimer.current);
    logoPressTimer.current = setTimeout(() => setShowDemoControls(true), 850);
  }

  function endLogoPress(): void {
    if (logoPressTimer.current) {
      clearTimeout(logoPressTimer.current);
      logoPressTimer.current = null;
    }
  }

  if (!ready || !state || splashVisible) {
    return (
      <main
        className={`farmer-splash flex min-h-dvh items-center justify-center bg-canvas px-5 ${splashExiting ? "is-exiting" : ""}`}
      >
        <section className="flex w-full max-w-sm flex-col items-center text-center">
          <Image
            src="/smart-crop-doctor-logo.png"
            alt=""
            width={128}
            height={128}
            priority
            className="size-28 rounded-full object-contain shadow-raised"
          />
          <h1 className="mt-5 text-2xl font-bold tracking-tight text-ink">Smart Crop Doctor</h1>
          {loadError ? (
            <div role="alert" className="mt-5 space-y-3">
              <ShieldWarningIcon className="mx-auto size-9 text-clay" aria-hidden />
              <h1 className="text-xl font-bold">Farm information could not be loaded</h1>
              <p className="text-ink-muted">{loadError}</p>
              <Button type="button" onClick={() => window.location.reload()}>
                Try again
              </Button>
            </div>
          ) : (
            <div className="mt-6 flex flex-col items-center gap-3" aria-live="polite">
              <span
                className="size-7 animate-spin rounded-full border-[3px] border-brand/20 border-t-brand"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-ink-muted">Loading your farm…</p>
            </div>
          )}
        </section>
      </main>
    );
  }

  return (
    <div className="min-h-dvh bg-canvas">
      <header className="sticky top-0 z-30 border-b border-line bg-canvas/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <button
            type="button"
            className="flex min-h-11 items-center gap-2 rounded-xl text-left"
            aria-label="Smart Crop Doctor home"
            onClick={() => account && setScreen("home")}
            onPointerDown={startLogoPress}
            onPointerUp={endLogoPress}
            onPointerLeave={endLogoPress}
            onPointerCancel={endLogoPress}
          >
            <Image
              src="/smart-crop-doctor-logo.png"
              alt=""
              width={40}
              height={40}
              className="size-10 rounded-full object-contain"
            />
            <span className="leading-tight">
              <span className="block font-bold text-ink">Smart Crop Doctor</span>
            </span>
          </button>
          <div className="flex items-center gap-2">
            {account ? (
              <>
                <button
                  type="button"
                  onClick={() => setScreen("notifications")}
                  className="relative flex size-11 items-center justify-center rounded-full bg-surface shadow-soft"
                  aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
                >
                  <BellIcon className="size-5" aria-hidden />
                  {unreadCount ? (
                    <span className="absolute -top-1 -right-1 flex min-w-5 items-center justify-center rounded-full bg-clay px-1 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  ) : null}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateState((current) => ({ ...current, currentAccountId: null }));
                    setScreen("login");
                  }}
                  className="min-h-11 rounded-xl px-3 text-sm font-semibold text-brand hover:bg-field"
                >
                  Sign out
                </button>
              </>
            ) : null}
          </div>
        </div>
      </header>

      {loadError ? (
        <div className="mx-auto mt-3 max-w-6xl px-4 sm:px-6">
          <div role="alert" className="rounded-xl bg-clay-soft px-4 py-3 text-sm text-clay">
            {loadError}
          </div>
        </div>
      ) : null}

      <main className="mx-auto max-w-6xl px-4 pt-6 pb-28 sm:px-6 sm:pt-8">
        {error ? (
          <div
            role="alert"
            className="mb-4 rounded-xl bg-clay-soft px-4 py-3 font-semibold text-clay"
          >
            {error}
          </div>
        ) : null}

        {screen === "login" ? (
          <LoginScreen
            phone={phone}
            setPhone={setPhone}
            onPhoneContinue={() => {
              const normalizedPhone = phone.replace(/\D/g, "");
              if (normalizedPhone.length !== 10) {
                setError("Enter a valid 10-digit mobile number.");
                return;
              }
              beginOtp(normalizedPhone);
            }}
            error={error}
          />
        ) : null}

        {screen === "otp" ? (
          <OtpScreen
            otp={otp}
            setOtp={setOtp}
            onSubmit={verifyOtp}
            onBack={() => setScreen("login")}
            error={error}
          />
        ) : null}

        {screen === "onboarding" ? (
          <OnboardingScreen
            account={account}
            onSubmit={createAccount}
            onBack={() => setScreen("login")}
            additionalFarm={additionalFarm}
            setAdditionalFarm={setAdditionalFarm}
            error={error}
          />
        ) : null}

        {account && screen === "home" ? (
          <HomeScreen
            account={account}
            farms={ownFarms}
            state={state}
            activeFarm={activeFarm}
            onSelectFarm={(farm) => setActiveFarmId(farm.id)}
            onBookSurvey={() => {
              setError("");
              setScreen("survey");
            }}
            onBookSpray={() => {
              setSelectedZoneFindingId("");
              setError("");
              setScreen("spray");
            }}
            onBookings={() => setScreen("bookings")}
            onReport={openReport}
            onOpenBooking={(bookingId) => {
              setActiveBookingId(bookingId);
              setScreen("booking");
            }}
            onOpenAlert={(alert) => {
              if (alert.action === "booking" && alert.bookingId) {
                setActiveBookingId(alert.bookingId);
                setScreen("booking");
              } else {
                const farm = state.farms.find((item) => item.id === alert.farmId);
                if (farm) openReport(farm);
              }
            }}
            onDismissAlert={dismissAlert}
            onAddFarm={() => {
              setAdditionalFarm(false);
              setScreen("onboarding");
            }}
          />
        ) : null}

        {account && screen === "survey" ? (
          <SurveyBookingScreen
            farms={ownFarms}
            initialFarm={activeFarm}
            error={error}
            onBack={() => setScreen("home")}
            onSubmit={(event, farm, scanTypes, note) =>
              createBooking(event, "survey", farm, scanTypes, "", farm.areaAcres, "", note)
            }
          />
        ) : null}

        {account && screen === "spray" ? (
          <SprayBookingScreen
            farms={ownFarms}
            state={state}
            initialFarm={activeFarm}
            initialFindingId={selectedZoneFindingId}
            error={error}
            onBack={() => setScreen("home")}
            onSubmit={(event, farm, purpose, area, product, note) =>
              createBooking(event, "spray", farm, [], purpose, area, product, note)
            }
          />
        ) : null}

        {account && screen === "bookings" ? (
          <BookingsScreen
            bookings={visibleBookings}
            farms={ownFarms}
            activeTab={bookingTab}
            setActiveTab={setBookingTab}
            onOpen={(bookingId) => {
              setActiveBookingId(bookingId);
              setScreen("booking");
            }}
            onBack={() => setScreen("home")}
          />
        ) : null}

        {account && screen === "booking" ? (
          <BookingDetailScreen
            booking={visibleBookings.find((item) => item.id === activeBookingId)}
            farm={ownFarms.find(
              (item) =>
                item.id ===
                visibleBookings.find((booking) => booking.id === activeBookingId)?.farmId
            )}
            onBack={() => setScreen("bookings")}
            onReport={(farm) => openReport(farm)}
            onToast={showToast}
            onCancel={(bookingId) =>
              updateState((current) => {
                const booking = current.bookings.find((item) => item.id === bookingId);
                if (
                  !booking ||
                  [
                    "pilot_on_way",
                    "in_progress",
                    "processing",
                    "report_ready",
                    "completed",
                    "cancelled",
                  ].includes(booking.status)
                ) {
                  return current;
                }

                const farm = current.farms.find((item) => item.id === booking.farmId);
                const timestamp = todayTimestamp();
                return {
                  ...current,
                  bookings: current.bookings.map((item) =>
                    item.id === bookingId
                      ? {
                          ...item,
                          status: "cancelled",
                          timeline: [...item.timeline, { status: "cancelled", at: timestamp }],
                        }
                      : item
                  ),
                  notifications: farm
                    ? [
                        {
                          id: `notice-${createId()}`,
                          farmId: farm.id,
                          title: `${booking.service === "survey" ? "Survey" : "Spray"} booking cancelled`,
                          body: `${farm.name} · ${formatDate(booking.date)} · ${booking.slot}`,
                          bookingId,
                          read: false,
                          date: timestamp.slice(0, 10),
                        },
                        ...current.notifications,
                      ]
                    : current.notifications,
                };
              })
            }
          />
        ) : null}

        {account && screen === "report" && activeFarm ? (
          <ReportScreen
            farm={activeFarm}
            report={latestReport(state, activeFarm)}
            checkedFindingIds={state.checkedFindingIds}
            onBack={() => setScreen("home")}
            onBookSpray={(findingId) => {
              setSelectedZoneFindingId(findingId);
              setScreen("spray");
            }}
            onMarkChecked={(findingId) =>
              updateState((current) => ({
                ...current,
                checkedFindingIds: current.checkedFindingIds.includes(findingId)
                  ? current.checkedFindingIds
                  : [...current.checkedFindingIds, findingId],
                alerts: current.alerts.map((alert) =>
                  alert.farmId === activeFarm.id && alert.findingId === findingId
                    ? { ...alert, active: false }
                    : alert
                ),
              }))
            }
            onToast={showToast}
          />
        ) : null}

        {account && screen === "notifications" ? (
          <NotificationsScreen
            notifications={state.notifications.filter((item) =>
              ownFarms.some((farm) => farm.id === item.farmId)
            )}
            farms={ownFarms}
            onBack={() => setScreen("home")}
            onOpen={openNotification}
            onMarkAllRead={() =>
              updateState((current) => ({
                ...current,
                notifications: current.notifications.map((item) =>
                  ownFarms.some((farm) => farm.id === item.farmId) ? { ...item, read: true } : item
                ),
              }))
            }
          />
        ) : null}
      </main>

      {account && ["home", "bookings", "notifications"].includes(screen) ? (
        <nav
          aria-label="Main navigation"
          className="fixed inset-x-0 bottom-0 z-30 flex justify-center border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] shadow-nav backdrop-blur"
        >
          <div className="flex w-full max-w-xl">
            <BottomNavigationButton
              active={screen === "home"}
              icon={<HouseIcon />}
              label="Home"
              onClick={() => setScreen("home")}
            />
            <BottomNavigationButton
              active={screen === "bookings"}
              icon={<CalendarDotsIcon />}
              label="Bookings"
              onClick={() => setScreen("bookings")}
            />
            <BottomNavigationButton
              active={screen === "notifications"}
              icon={<BellIcon />}
              label="Updates"
              count={unreadCount}
              onClick={() => setScreen("notifications")}
            />
          </div>
        </nav>
      ) : null}

      {showDemoControls ? (
        <DemoControls
          bookings={visibleBookings}
          onClose={() => setShowDemoControls(false)}
          onAdvance={(bookingId) => updateState((current) => advanceBooking(current, bookingId))}
        />
      ) : null}
      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 bottom-24 z-50 max-w-sm rounded-xl bg-ink px-4 py-3 text-sm font-semibold text-white shadow-raised"
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}

function LoginScreen({
  phone,
  setPhone,
  onPhoneContinue,
  error,
}: {
  phone: string;
  setPhone: (value: string) => void;
  onPhoneContinue: () => void;
  error: string;
}) {
  return (
    <div className="mx-auto max-w-md">
      <Panel className="p-5 sm:p-7">
        <SectionTitle eyebrow="Farmer access" title="Sign in" />
        <p className="mb-5 text-ink-muted">Enter your mobile number to continue.</p>
        <Field label="Mobile number">
          <input
            className={controlClass}
            inputMode="numeric"
            autoComplete="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            placeholder="10-digit mobile number"
            aria-label="Mobile number"
          />
        </Field>
        {error ? (
          <p role="alert" className="mt-3 text-sm font-semibold text-clay">
            {error}
          </p>
        ) : null}
        <Button type="button" block className="mt-4" onClick={onPhoneContinue}>
          Continue
        </Button>
      </Panel>
    </div>
  );
}

function OtpScreen({
  otp,
  setOtp,
  onSubmit,
  onBack,
  error,
}: {
  otp: string;
  setOtp: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onBack: () => void;
  error: string;
}) {
  return (
    <div className="mx-auto max-w-md">
      <button
        type="button"
        onClick={onBack}
        className="mb-4 inline-flex min-h-11 items-center gap-2 font-semibold text-brand"
      >
        <ArrowLeftIcon aria-hidden /> Back
      </button>
      <Panel className="p-6 sm:p-8">
        <span className="mb-4 flex size-12 items-center justify-center rounded-xl bg-brand-soft text-brand">
          <ShieldWarningIcon className="size-6" aria-hidden />
        </span>
        <SectionTitle eyebrow="One-time code" title="Verify your number" />
        <p className="mb-5 text-ink-muted">Enter the 6-digit code to continue.</p>
        <form onSubmit={onSubmit}>
          <Field label="6-digit code">
            <input
              className={controlClass}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={otp}
              onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="••••••"
              aria-label="6-digit code"
            />
          </Field>
          {error ? (
            <p role="alert" className="mt-3 text-sm font-semibold text-clay">
              {error}
            </p>
          ) : null}
          <Button type="submit" block className="mt-5">
            Continue
          </Button>
        </form>
      </Panel>
    </div>
  );
}

function OnboardingScreen({
  account,
  onSubmit,
  onBack,
  additionalFarm,
  setAdditionalFarm,
  error,
}: {
  account?: DemoAccount;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onBack: () => void;
  additionalFarm: boolean;
  setAdditionalFarm: (value: boolean) => void;
  error: string;
}) {
  const locationParts = account?.location.split(",").map((part) => part.trim()) ?? [];
  const defaultState = locationParts.find((part) => LOCATION_DISTRICTS[part]) ?? "Andhra Pradesh";
  const defaultDistrict =
    LOCATION_DISTRICTS[defaultState].find((district) =>
      locationParts.some((part) => part === district)
    ) ?? LOCATION_DISTRICTS[defaultState][0];
  const defaultVillage =
    locationParts[0] && locationParts[0] !== defaultDistrict ? locationParts[0] : "";
  const [selectedState, setSelectedState] = useState(defaultState);
  const [district, setDistrict] = useState(defaultDistrict);

  return (
    <div className="mx-auto max-w-2xl">
      <button
        type="button"
        onClick={onBack}
        className="mb-4 inline-flex min-h-11 items-center gap-2 font-semibold text-brand"
      >
        <ArrowLeftIcon aria-hidden /> Back
      </button>
      <Panel className="p-5 sm:p-8">
        <SectionTitle
          eyebrow={account ? "Add a farm" : "Get started"}
          title={account ? "Add another farm" : "Tell us about your farm"}
        />
        <p className="mb-5 text-ink-muted">
          {account
            ? "The new farm will be added to your account."
            : "Add your details to create an account and register your farm."}
        </p>
        <form onSubmit={onSubmit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Your name">
              <input
                name="name"
                className={controlClass}
                required
                autoComplete="name"
                defaultValue={account?.name}
                placeholder="e.g. Ramesh Kumar"
              />
            </Field>
            <Field label="Village">
              <input
                name="village"
                className={controlClass}
                required
                defaultValue={defaultVillage}
                placeholder="e.g. Tadepalligudem"
              />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="State">
              <select
                name="state"
                className={controlClass}
                value={selectedState}
                onChange={(event) => {
                  const nextState = event.target.value;
                  setSelectedState(nextState);
                  setDistrict(LOCATION_DISTRICTS[nextState][0] ?? "");
                }}
              >
                {Object.keys(LOCATION_DISTRICTS).map((stateName) => (
                  <option key={stateName} value={stateName}>
                    {stateName}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="District">
              <select
                name="district"
                className={controlClass}
                value={district}
                onChange={(event) => setDistrict(event.target.value)}
                required
              >
                {LOCATION_DISTRICTS[selectedState].map((districtName) => (
                  <option key={districtName} value={districtName}>
                    {districtName}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="rounded-2xl bg-canvas p-4">
            <h2 className="mb-4 font-bold">First farm</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Farm name">
                <input
                  name="farmName"
                  className={controlClass}
                  required
                  placeholder="e.g. East Plot"
                />
              </Field>
              <Field label="Crop">
                <select name="crop" className={controlClass}>
                  <option>Chilli</option>
                  <option>Paddy</option>
                  <option>Other</option>
                </select>
              </Field>
              <Field label="Area (acres)">
                <input
                  name="area"
                  className={controlClass}
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  placeholder="2.5"
                />
              </Field>
            </div>
          </div>
          <button
            type="button"
            aria-pressed={additionalFarm}
            onClick={() => setAdditionalFarm(!additionalFarm)}
            className="inline-flex min-h-11 items-center gap-2 font-semibold text-brand"
          >
            <PlusIcon aria-hidden /> {additionalFarm ? "Remove second farm" : "Add another farm"}
          </button>
          {additionalFarm ? (
            <div className="grid gap-4 rounded-2xl bg-canvas p-4 sm:grid-cols-2">
              <Field label="Second farm name">
                <input
                  name="farmName2"
                  className={controlClass}
                  required={additionalFarm}
                  placeholder="e.g. Canal Plot"
                />
              </Field>
              <Field label="Second crop">
                <select name="crop2" className={controlClass}>
                  <option>Chilli</option>
                  <option>Paddy</option>
                  <option>Other</option>
                </select>
              </Field>
              <Field label="Second farm area (acres)">
                <input
                  name="area2"
                  className={controlClass}
                  type="number"
                  step="0.01"
                  min="0.01"
                  required={additionalFarm}
                  placeholder="1.5"
                />
              </Field>
            </div>
          ) : null}
          {error ? (
            <p role="alert" className="text-sm font-semibold text-clay">
              {error}
            </p>
          ) : null}
          <Button type="submit" block>
            {account ? "Save farm and open home" : "Create account and open home"}
          </Button>
        </form>
      </Panel>
    </div>
  );
}

function BottomNavigationButton({
  active,
  icon,
  label,
  count,
  onClick,
}: {
  active: boolean;
  icon: ReactNode;
  label: string;
  count?: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`relative flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-xs font-bold ${active ? "text-brand" : "text-ink-muted"}`}
    >
      <span
        className={`flex size-8 items-center justify-center rounded-full ${active ? "bg-brand-soft" : ""}`}
      >
        {icon}
      </span>
      {label}
      {count ? (
        <span className="absolute top-1 left-1/2 ml-3 flex size-4 items-center justify-center rounded-full bg-clay text-[9px] text-white">
          {count}
        </span>
      ) : null}
    </button>
  );
}

function HomeScreen({
  account,
  farms,
  state,
  activeFarm,
  onSelectFarm,
  onBookSurvey,
  onBookSpray,
  onBookings,
  onReport,
  onOpenBooking,
  onOpenAlert,
  onDismissAlert,
  onAddFarm,
}: {
  account: DemoAccount;
  farms: DemoFarm[];
  state: DemoState;
  activeFarm?: DemoFarm;
  onSelectFarm: (farm: DemoFarm) => void;
  onBookSurvey: () => void;
  onBookSpray: () => void;
  onBookings: () => void;
  onReport: (farm: DemoFarm) => void;
  onOpenBooking: (bookingId: string) => void;
  onOpenAlert: (alert: DemoState["alerts"][number]) => void;
  onDismissAlert: (alertId: string) => void;
  onAddFarm: () => void;
}) {
  const currentWeather =
    state.weather.find((item) => item.farmId === activeFarm?.id) ??
    state.weather.find(
      (item) => item.farmId === (activeFarm?.crop === "Paddy" ? "farm-paddy" : "farm-chilli")
    );
  const alerts = state.alerts.filter(
    (alert) => alert.active && farms.some((farm) => farm.id === alert.farmId)
  );
  const upcoming = state.bookings
    .filter(
      (booking) =>
        farms.some((farm) => farm.id === booking.farmId) &&
        !["report_ready", "completed", "cancelled"].includes(booking.status)
    )
    .slice(0, 2);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-1 text-sm font-semibold text-ink-muted">
            Good day, {account.name.split(" ")[0]}
          </p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">How is your farm today?</h1>
        </div>
        {farms.length > 1 ? (
          <Field label="Selected farm" className="w-full sm:max-w-xs">
            <select
              className={controlClass}
              value={activeFarm?.id ?? ""}
              onChange={(event) => {
                const farm = farms.find((item) => item.id === event.target.value);
                if (farm) onSelectFarm(farm);
              }}
            >
              {farms.map((farm) => (
                <option key={farm.id} value={farm.id}>
                  {farm.name} · {farm.crop}
                </option>
              ))}
            </select>
          </Field>
        ) : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={onBookSurvey}
          className="group flex min-h-28 items-center gap-4 rounded-2xl bg-brand p-5 text-left text-white shadow-raised transition hover:-translate-y-0.5"
        >
          <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white/15">
            <LeafIcon className="size-7" weight="fill" aria-hidden />
          </span>
          <span>
            <span className="block text-lg font-bold">Book a crop scan</span>
            <span className="block text-sm text-white/75">See crop vigour and field zones</span>
          </span>
        </button>
        <button
          type="button"
          onClick={onBookSpray}
          className="group flex min-h-28 items-center gap-4 rounded-2xl bg-surface p-5 text-left text-ink shadow-soft transition hover:-translate-y-0.5"
        >
          <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand">
            <SprayBottleIcon className="size-7" aria-hidden />
          </span>
          <span>
            <span className="block text-lg font-bold">Book a spray</span>
            <span className="block text-sm text-ink-muted">Whole field or a report zone</span>
          </span>
        </button>
      </div>

      {currentWeather ? <WeatherCard weather={currentWeather} compact /> : null}

      {alerts.length ? (
        <section>
          <SectionTitle eyebrow="Needs your attention" title="Active alerts" />
          <div className="grid gap-3 sm:grid-cols-2">
            {alerts.slice(0, 4).map((alert) => (
              <article
                key={alert.id}
                className="flex items-start gap-3 rounded-2xl border border-sun/30 bg-sun-soft p-4"
              >
                <ShieldWarningIcon className="mt-0.5 size-6 shrink-0 text-sun-ink" aria-hidden />
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-ink">{alert.title}</h3>
                  <p className="mt-1 text-sm text-ink-muted">{alert.body}</p>
                  <button
                    type="button"
                    onClick={() => onOpenAlert(alert)}
                    className="mt-3 min-h-10 font-bold text-brand underline underline-offset-2"
                  >
                    {alert.action === "booking" ? "View booking" : "View report"}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onDismissAlert(alert.id)}
                  className="min-h-10 min-w-10 rounded-lg text-sm font-semibold text-ink-muted hover:bg-white/60"
                  aria-label="Dismiss alert"
                >
                  ×
                </button>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      <section>
        <SectionTitle eyebrow="Your fields" title="My farms">
          <button
            type="button"
            onClick={onAddFarm}
            className="inline-flex min-h-11 items-center gap-1 rounded-xl px-3 font-bold text-brand hover:bg-brand-soft"
          >
            <PlusIcon aria-hidden /> Add farm
          </button>
        </SectionTitle>
        {farms.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {farms.map((farm) => {
              const report = latestReport(state, farm);
              return (
                <article key={farm.id} className="rounded-2xl bg-surface p-5 shadow-soft">
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex size-12 items-center justify-center rounded-xl bg-leaf-soft text-leaf-ink">
                      <PlantIcon className="size-6" weight="fill" aria-hidden />
                    </span>
                    {report ? (
                      <span className="rounded-full bg-sun-soft px-3 py-1 text-xs font-bold text-sun-ink">
                        {report.healthScoreLabel} {report.healthScore}
                        {report.healthScoreUnit}
                      </span>
                    ) : (
                      <span className="rounded-full bg-field px-3 py-1 text-xs font-bold text-ink-muted">
                        No scan yet
                      </span>
                    )}
                  </div>
                  <h3 className="mt-4 text-xl font-bold">{farm.name}</h3>
                  <p className="mt-1 text-sm text-ink-muted">
                    {farm.crop} · {farm.areaAcres} acres
                  </p>
                  <p className="mt-1 inline-flex items-center gap-1 text-sm text-ink-muted">
                    <MapPinIcon aria-hidden /> {farm.location}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
                    <span className="text-xs text-ink-muted">
                      {report ? `Last scan ${formatDate(report.scanDate)}` : "Book your first scan"}
                    </span>
                    {report ? (
                      <button
                        type="button"
                        onClick={() => onReport(farm)}
                        className="min-h-10 rounded-lg px-3 font-bold text-brand hover:bg-brand-soft"
                      >
                        View report
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={onBookSurvey}
                        className="min-h-10 rounded-lg px-3 font-bold text-brand hover:bg-brand-soft"
                      >
                        Book scan
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <Panel className="text-center">
            <p className="text-ink-muted">Add a farm to book a crop scan or spray.</p>
            <Button type="button" className="mt-4" onClick={onAddFarm}>
              Add my first farm
            </Button>
          </Panel>
        )}
      </section>

      <section>
        <SectionTitle eyebrow="Coming up" title="Upcoming bookings">
          <button type="button" onClick={onBookings} className="min-h-10 px-2 font-bold text-brand">
            All bookings
          </button>
        </SectionTitle>
        {upcoming.length ? (
          <div className="grid gap-3 md:grid-cols-2">
            {upcoming.map((booking) => {
              const farm = farms.find((item) => item.id === booking.farmId);
              return (
                <button
                  type="button"
                  key={booking.id}
                  onClick={() => onOpenBooking(booking.id)}
                  className="flex min-h-20 items-center gap-3 rounded-2xl bg-surface p-4 text-left shadow-soft hover:shadow-raised"
                >
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                    {booking.service === "survey" ? (
                      <LeafIcon aria-hidden />
                    ) : (
                      <SprayBottleIcon aria-hidden />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold">
                      {booking.service === "survey" ? "Crop scan" : "Spray"} · {farm?.name}
                    </span>
                    <span className="block text-sm text-ink-muted">
                      {formatDate(booking.date)} · {booking.slot}
                    </span>
                  </span>
                  <StatusBadge status={booking.status} service={booking.service} />
                </button>
              );
            })}
          </div>
        ) : (
          <p className="rounded-2xl bg-surface p-5 text-ink-muted shadow-soft">
            No upcoming bookings. Choose a service above to get started.
          </p>
        )}
      </section>
    </div>
  );
}

function WeatherCard({
  weather,
  compact = false,
}: {
  weather: DemoState["weather"][number];
  compact?: boolean;
}) {
  return (
    <Panel
      title="Weather for your farm"
      icon={<CloudSunIcon className="size-5" aria-hidden />}
      action={
        <span className="rounded-full bg-sky-soft px-3 py-1 text-xs font-bold text-sky">
          {weather.condition}
        </span>
      }
      className="overflow-hidden"
    >
      <div className="grid gap-5 md:grid-cols-[0.85fr_1.15fr]">
        <div>
          <div className="flex items-center gap-4">
            <SunIcon className="size-12 text-sun" weight="fill" aria-hidden />
            <div>
              <p className="text-4xl font-bold">{weather.temperatureC}°</p>
              <p className="text-sm text-ink-muted">
                Today {weather.lowC}° / {weather.highC}°
              </p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-3 text-sm text-ink-muted">
            <span className="inline-flex items-center gap-1">
              <WindIcon aria-hidden /> {weather.windKph} km/h
            </span>
            <span>Humidity {weather.humidityPercent}%</span>
            <span>Rain {weather.rainChancePercent}%</span>
          </div>
          <div
            className={`mt-4 rounded-xl p-3 ${weather.spraySuitable ? "bg-leaf-soft" : "bg-sun-soft"}`}
          >
            <p className={`font-bold ${weather.spraySuitable ? "text-leaf-ink" : "text-sun-ink"}`}>
              Spray suitability: {weather.spraySuitable ? "Looks suitable" : "Not suitable today"}
            </p>
            <p className="mt-1 text-sm text-ink-muted">{weather.suitabilityReason}</p>
          </div>
        </div>
        {!compact ? (
          <div>
            <h3 className="mb-3 font-bold">Next 5 days</h3>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {weather.forecast.map((day) => (
                <div key={day.day} className="rounded-xl bg-canvas p-3 text-center">
                  <p className="text-xs font-bold">{day.day}</p>
                  <CloudSunIcon className="mx-auto my-2 size-5 text-sun" aria-hidden />
                  <p className="text-sm font-bold">{day.highC}°</p>
                  <p className="text-xs text-ink-muted">
                    {day.lowC}° · {day.rainChancePercent}% rain
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-5 gap-1.5 self-center">
            {weather.forecast.map((day) => (
              <div key={day.day} className="rounded-xl bg-canvas p-2 text-center">
                <p className="text-[10px] font-bold">{day.day}</p>
                <p className="mt-1 text-sm font-bold">{day.highC}°</p>
                <p className="text-[10px] text-ink-muted">{day.rainChancePercent}% rain</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </Panel>
  );
}

function SurveyBookingScreen({
  farms,
  initialFarm,
  error,
  onBack,
  onSubmit,
}: {
  farms: DemoFarm[];
  initialFarm?: DemoFarm;
  error: string;
  onBack: () => void;
  onSubmit: (
    event: FormEvent<HTMLFormElement>,
    farm: DemoFarm,
    scanTypes: string[],
    note: string
  ) => void;
}) {
  const [farmId, setFarmId] = useState(initialFarm?.id ?? farms[0]?.id ?? "");
  const [scanTypes, setScanTypes] = useState<string[]>(["Crop Health Scan"]);
  const [note, setNote] = useState("");
  const farm = farms.find((item) => item.id === farmId);
  const estimate = farm ? Math.round(farm.areaAcres * SCAN_PRICE_PER_ACRE) : 0;
  function submit(event: FormEvent<HTMLFormElement>): void {
    if (farm) onSubmit(event, farm, scanTypes, note);
  }

  return (
    <div className="mx-auto max-w-3xl">
      <button
        type="button"
        onClick={onBack}
        className="mb-4 inline-flex min-h-11 items-center gap-2 font-semibold text-brand"
      >
        <ArrowLeftIcon aria-hidden /> Home
      </button>
      <Panel className="p-5 sm:p-8">
        <SectionTitle eyebrow="New booking · 1 of 5" title="Book a crop scan" />
        <p className="mb-5 text-ink-muted">
          Choose your farm and the questions you want the scan to help you explore.
        </p>
        <form onSubmit={submit} className="space-y-6">
          <Field label="1. Choose farm">
            <select
              className={controlClass}
              value={farmId}
              onChange={(event) => setFarmId(event.target.value)}
            >
              {farms.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} · {item.crop} · {item.areaAcres} acres
                </option>
              ))}
            </select>
          </Field>
          <fieldset>
            <legend className="mb-2 text-[13px] font-semibold">
              2. Choose one or more scan types
            </legend>
            <div className="space-y-2">
              {SCAN_OPTIONS.map((option) => (
                <label
                  key={option.name}
                  className="flex min-h-20 cursor-pointer items-start gap-3 rounded-xl border border-line bg-canvas p-4 hover:border-brand"
                >
                  <input
                    className="mt-1 size-5 accent-[var(--brand)]"
                    type="checkbox"
                    checked={scanTypes.includes(option.name)}
                    onChange={(event) =>
                      setScanTypes((current) =>
                        event.target.checked
                          ? [...current, option.name]
                          : current.filter((item) => item !== option.name)
                      )
                    }
                  />
                  <span className="flex-1">
                    <span className="block font-bold">{option.name}</span>
                    <span className="block text-sm text-ink-muted">{option.description}</span>
                    <span className="mt-1 block text-xs font-semibold text-brand">
                      {option.best}
                    </span>
                  </span>
                  <span className="text-xs font-bold text-ink-muted">
                    ₹{SCAN_PRICE_PER_ACRE}/acre
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="3. Preferred date">
              <input
                className={controlClass}
                name="date"
                type="date"
                min={todayDate()}
                defaultValue={localDateOffset(3)}
                required
              />
            </Field>
            <Field label="Preferred time slot">
              <select className={controlClass} name="slot" defaultValue="Morning · 9–12">
                <option>Morning · 9–12</option>
                <option>Midday · 12–2</option>
              </select>
            </Field>
          </div>
          <p className="rounded-xl bg-sky-soft p-3 text-sm text-sky">
            Drone scans need a clear sky. Midday light is often best for crop comparisons.
          </p>
          <Field label="4. What have you noticed? (optional)">
            <input
              className={controlClass}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Yellowing, curling leaves, wilting, pests, patchy growth…"
            />
          </Field>
          <div className="flex flex-wrap gap-2">
            {["Yellowing", "Curling leaves", "Wilting", "Pests seen", "Patchy growth"].map(
              (item) => (
                <button
                  type="button"
                  key={item}
                  onClick={() =>
                    setNote((current) => (current ? `${current}, ${item.toLowerCase()}` : item))
                  }
                  className="min-h-10 rounded-full bg-field px-3 text-sm font-semibold hover:bg-brand-soft"
                >
                  {item}
                </button>
              )
            )}
          </div>
          {farm ? (
            <div className="rounded-2xl bg-brand-soft p-4">
              <h2 className="font-bold">5. Review your scan</h2>
              <p className="mt-1 text-sm text-ink-muted">
                {farm.name} · {farm.crop} · {farm.areaAcres} acres
              </p>
              <p className="mt-2 text-sm">
                {scanTypes.length ? scanTypes.join(", ") : "Choose at least one scan"} · One flight
                covers your selected scan types
              </p>
              <p className="mt-2 text-xl font-bold text-brand">
                Estimated total: {formatRupees(estimate)}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                Final pricing is confirmed by the field team.
              </p>
            </div>
          ) : null}
          {error ? (
            <p role="alert" className="font-semibold text-clay">
              {error}
            </p>
          ) : null}
          <Button type="submit" block>
            Confirm scan booking
          </Button>
        </form>
      </Panel>
    </div>
  );
}

function SprayBookingScreen({
  farms,
  state,
  initialFarm,
  initialFindingId,
  error,
  onBack,
  onSubmit,
}: {
  farms: DemoFarm[];
  state: DemoState;
  initialFarm?: DemoFarm;
  initialFindingId: string;
  error: string;
  onBack: () => void;
  onSubmit: (
    event: FormEvent<HTMLFormElement>,
    farm: DemoFarm,
    purpose: string,
    area: number,
    product: string,
    note: string
  ) => void;
}) {
  const [farmId, setFarmId] = useState(initialFarm?.id ?? farms[0]?.id ?? "");
  const [purpose, setPurpose] = useState("Pesticide");
  const [zoneId, setZoneId] = useState(initialFindingId);
  const [productMode, setProductMode] = useState("recommend");
  const farm = farms.find((item) => item.id === farmId);
  const report = latestReport(state, farm);
  const zones = report?.findings.filter((finding) => finding.sprayRelevant) ?? [];
  const [areaMode, setAreaMode] = useState(initialFindingId ? "zone" : "whole");
  const selectedZone = zones.find((finding) => finding.id === zoneId);
  const acres =
    areaMode === "zone" && selectedZone && farm
      ? Math.min(selectedZone.areaAcres, farm.areaAcres)
      : (farm?.areaAcres ?? 0);

  function submit(event: FormEvent<HTMLFormElement>): void {
    if (!farm) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const product =
      productMode === "recommend"
        ? "Agronomist to recommend"
        : String(data.get("product") ?? "").trim();
    const note = String(data.get("note") ?? "").trim();
    onSubmit(event, farm, purpose, acres, product, note);
  }

  return (
    <div className="mx-auto max-w-3xl">
      <button
        type="button"
        onClick={onBack}
        className="mb-4 inline-flex min-h-11 items-center gap-2 font-semibold text-brand"
      >
        <ArrowLeftIcon aria-hidden /> Home
      </button>
      <Panel className="p-5 sm:p-8">
        <SectionTitle eyebrow="New booking · spray" title="Book a drone spray" />
        <p className="mb-5 text-ink-muted">
          A field team confirms the product and weather conditions before spraying.
        </p>
        <form onSubmit={submit} className="space-y-5">
          <Field label="1. Choose farm">
            <select
              className={controlClass}
              value={farmId}
              onChange={(event) => {
                setFarmId(event.target.value);
                setZoneId("");
                setAreaMode("whole");
              }}
            >
              {farms.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} · {item.crop} · {item.areaAcres} acres
                </option>
              ))}
            </select>
          </Field>
          <Field label="2. Spray purpose">
            <select
              className={controlClass}
              value={purpose}
              onChange={(event) => setPurpose(event.target.value)}
            >
              <option>Pesticide</option>
              <option>Fungicide</option>
              <option>Fertiliser (liquid)</option>
              <option>Herbicide</option>
              <option>Growth promoter</option>
            </select>
          </Field>
          <fieldset>
            <legend className="mb-2 text-[13px] font-semibold">3. Spray area</legend>
            <div className="space-y-2">
              <label className="flex min-h-14 items-center gap-3 rounded-xl bg-canvas px-4">
                <input
                  type="radio"
                  name="areaMode"
                  checked={areaMode === "whole"}
                  onChange={() => setAreaMode("whole")}
                  className="size-5 accent-[var(--brand)]"
                />
                <span className="font-semibold">Whole field · {farm?.areaAcres ?? 0} acres</span>
              </label>
              {zones.length ? (
                <>
                  <label className="flex min-h-14 items-center gap-3 rounded-xl bg-canvas px-4">
                    <input
                      type="radio"
                      name="areaMode"
                      checked={areaMode === "zone"}
                      onChange={() => {
                        setAreaMode("zone");
                        if (!zoneId) setZoneId(zones[0]?.id ?? "");
                      }}
                      className="size-5 accent-[var(--brand)]"
                    />
                    <span className="font-semibold">Only a zone from my latest scan</span>
                  </label>
                  {areaMode === "zone" ? (
                    <select
                      className={controlClass}
                      aria-label="Affected scan zone"
                      value={zoneId}
                      onChange={(event) => setZoneId(event.target.value)}
                    >
                      {zones.map((finding) => (
                        <option key={finding.id} value={finding.id}>
                          {finding.areaAcres} acres · {finding.title} · {finding.where}
                        </option>
                      ))}
                    </select>
                  ) : null}
                </>
              ) : (
                <p className="text-sm text-ink-muted">
                  A saved scan zone is not available for this farm yet.
                </p>
              )}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 text-[13px] font-semibold">4. Product</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="flex min-h-14 items-center gap-3 rounded-xl bg-canvas px-4">
                <input
                  type="radio"
                  name="productMode"
                  checked={productMode === "recommend"}
                  onChange={() => setProductMode("recommend")}
                  className="size-5 accent-[var(--brand)]"
                />
                <span className="font-semibold">Ask an agronomist to recommend</span>
              </label>
              <label className="flex min-h-14 items-center gap-3 rounded-xl bg-canvas px-4">
                <input
                  type="radio"
                  name="productMode"
                  checked={productMode === "provide"}
                  onChange={() => setProductMode("provide")}
                  className="size-5 accent-[var(--brand)]"
                />
                <span className="font-semibold">I will provide the product</span>
              </label>
            </div>
            {productMode === "provide" ? (
              <Field label="Product name" className="mt-3">
                <input
                  name="product"
                  className={controlClass}
                  placeholder="Enter product name"
                  required
                />
              </Field>
            ) : (
              <p className="mt-3 rounded-xl bg-sky-soft p-3 text-sm text-sky">
                A team member will confirm a suitable product with you. No chemical or dose is
                prescribed by a qualified agronomist.
              </p>
            )}
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="5. Preferred date">
              <input
                className={controlClass}
                name="date"
                type="date"
                min={todayDate()}
                defaultValue={localDateOffset(4)}
                required
              />
            </Field>
            <Field label="Preferred time slot">
              <select className={controlClass} name="slot" defaultValue="Morning · 9–12">
                <option>Morning · 9–12</option>
                <option>Midday · 12–2</option>
              </select>
            </Field>
          </div>
          {farm ? (
            <WeatherCard
              weather={
                state.weather.find((item) => item.farmId === farm.id) ??
                state.weather.find(
                  (item) => item.farmId === (farm.crop === "Paddy" ? "farm-paddy" : "farm-chilli")
                ) ??
                state.weather[0]!
              }
            />
          ) : null}
          <p className="rounded-xl bg-sun-soft p-3 text-sm text-sun-ink">
            Spraying may be delayed if rain is expected within 12 hours or wind is above about 15
            km/h. The field team confirms conditions.
          </p>
          <Field label="Additional note (optional)">
            <textarea
              name="note"
              className={`${controlClass} min-h-24 resize-y`}
              placeholder="Tell the field team anything useful…"
            />
          </Field>
          <div className="rounded-2xl bg-brand-soft p-4">
            <h2 className="font-bold">6. Review</h2>
            <p className="mt-1 text-sm text-ink-muted">
              {farm?.name} · {purpose} · {acres} acres · estimated water 40 L/acre
            </p>
            <p className="mt-2 text-xl font-bold text-brand">
              Estimated total: {formatRupees(Math.round(acres * SPRAY_PRICE_PER_ACRE))}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Final pricing is confirmed by the field team.
            </p>
          </div>
          {error ? (
            <p role="alert" className="font-semibold text-clay">
              {error}
            </p>
          ) : null}
          <Button type="submit" block>
            Confirm spray booking
          </Button>
        </form>
      </Panel>
    </div>
  );
}

function BookingsScreen({
  bookings,
  farms,
  activeTab,
  setActiveTab,
  onOpen,
  onBack,
}: {
  bookings: DemoBooking[];
  farms: DemoFarm[];
  activeTab: BookingTab;
  setActiveTab: (tab: BookingTab) => void;
  onOpen: (bookingId: string) => void;
  onBack: () => void;
}) {
  const filtered = bookings.filter((booking) => {
    if (activeTab === "Cancelled") return booking.status === "cancelled";
    if (activeTab === "Completed") return ["report_ready", "completed"].includes(booking.status);
    return !["cancelled", "report_ready", "completed"].includes(booking.status);
  });
  return (
    <div>
      <button
        type="button"
        onClick={onBack}
        className="mb-4 inline-flex min-h-11 items-center gap-2 font-semibold text-brand"
      >
        <ArrowLeftIcon aria-hidden /> Home
      </button>
      <SectionTitle eyebrow="Your activity" title="My bookings" />
      <div className="mb-5 flex gap-2 rounded-xl bg-field p-1">
        {(["Upcoming", "Completed", "Cancelled"] as const).map((tab) => (
          <button
            type="button"
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`min-h-11 flex-1 rounded-lg px-3 font-semibold ${activeTab === tab ? "bg-surface text-brand shadow-soft" : "text-ink-muted"}`}
          >
            {tab}
          </button>
        ))}
      </div>
      {filtered.length ? (
        <div className="space-y-3">
          {filtered.map((booking) => {
            const farm = farms.find((item) => item.id === booking.farmId);
            return (
              <button
                type="button"
                key={booking.id}
                onClick={() => onOpen(booking.id)}
                className="flex min-h-24 w-full items-center gap-3 rounded-2xl bg-surface p-4 text-left shadow-soft hover:shadow-raised"
              >
                <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                  {booking.service === "survey" ? (
                    <LeafIcon aria-hidden />
                  ) : (
                    <SprayBottleIcon aria-hidden />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">
                    {booking.service === "survey"
                      ? "Multispectral survey"
                      : booking.purpose || "Spray"}{" "}
                    · {farm?.name}
                  </span>
                  <span className="block text-sm text-ink-muted">
                    {formatDate(booking.date)} · {booking.slot} · {booking.id}
                  </span>
                </span>
                <StatusBadge status={booking.status} service={booking.service} />
              </button>
            );
          })}
        </div>
      ) : (
        <Panel className="text-center text-ink-muted">
          No {activeTab.toLowerCase()} bookings yet.
        </Panel>
      )}
    </div>
  );
}

function BookingDetailScreen({
  booking,
  farm,
  onBack,
  onReport,
  onToast,
  onCancel,
}: {
  booking?: DemoBooking;
  farm?: DemoFarm;
  onBack: () => void;
  onReport: (farm: DemoFarm) => void;
  onToast: (message: string) => void;
  onCancel: (bookingId: string) => void;
}) {
  if (!booking || !farm) {
    return (
      <Panel>
        <p role="alert">This booking is not available for this account.</p>
        <Button type="button" className="mt-4" onClick={onBack}>
          Back to bookings
        </Button>
      </Panel>
    );
  }
  const flow = BOOKING_FLOW[booking.service];
  const canCancel = ![
    "pilot_on_way",
    "in_progress",
    "processing",
    "report_ready",
    "completed",
    "cancelled",
  ].includes(booking.status);
  return (
    <div className="mx-auto max-w-3xl">
      <button
        type="button"
        onClick={onBack}
        className="mb-4 inline-flex min-h-11 items-center gap-2 font-semibold text-brand"
      >
        <ArrowLeftIcon aria-hidden /> My bookings
      </button>
      <Panel className="p-5 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-bold uppercase tracking-wide text-brand">
              {booking.service === "survey" ? "Multispectral survey" : "Drone spray"}
            </p>
            <h1 className="mt-1 text-2xl font-bold">{farm.name}</h1>
            <p className="mt-1 text-sm text-ink-muted">
              {booking.id} · {farm.crop}
            </p>
          </div>
          <StatusBadge status={booking.status} service={booking.service} />
        </div>
        <div className="mt-5 grid gap-3 rounded-2xl bg-canvas p-4 sm:grid-cols-2">
          <p>
            <span className="block text-xs font-bold uppercase text-ink-faint">Date and slot</span>
            <span className="font-semibold">
              {formatDate(booking.date)} · {booking.slot}
            </span>
          </p>
          <p>
            <span className="block text-xs font-bold uppercase text-ink-faint">Area</span>
            <span className="font-semibold">{booking.areaAcres} acres</span>
          </p>
          <p>
            <span className="block text-xs font-bold uppercase text-ink-faint">
              Estimated price
            </span>
            <span className="font-semibold">{formatRupees(booking.price)}</span>
          </p>
          <p>
            <span className="block text-xs font-bold uppercase text-ink-faint">Pilot</span>
            <span className="font-semibold">{booking.pilot || "Assigned after confirmation"}</span>
          </p>
        </div>
        {booking.scanTypes.length ? (
          <p className="mt-4 text-sm">
            <strong>Scan types:</strong> {booking.scanTypes.join(", ")}
          </p>
        ) : null}
        {booking.purpose ? (
          <p className="mt-2 text-sm">
            <strong>Purpose:</strong> {booking.purpose} · {booking.product}
          </p>
        ) : null}
        {booking.note ? (
          <p className="mt-2 text-sm text-ink-muted">
            <strong>Note:</strong> {booking.note}
          </p>
        ) : null}
        <section className="mt-7">
          <h2 className="mb-4 text-lg font-bold">Booking progress</h2>
          <ol className="space-y-0">
            {flow.map((status, index) => {
              const event = booking.timeline.find((item) => item.status === status);
              const isCurrent = booking.status === status;
              const reached = Boolean(event);
              return (
                <li key={status} className="relative flex min-h-14 gap-3">
                  {index < flow.length - 1 ? (
                    <span
                      className={`absolute top-7 left-[11px] h-full w-0.5 ${reached ? "bg-leaf" : "bg-line"}`}
                      aria-hidden
                    />
                  ) : null}
                  <span
                    className={`relative z-10 mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full ${reached ? "bg-leaf text-white" : "border-2 border-line bg-surface"}`}
                  >
                    {reached ? <CheckIcon className="size-4" weight="bold" aria-hidden /> : null}
                  </span>
                  <span className="flex flex-1 items-start justify-between gap-2 pb-4">
                    <span
                      className={
                        isCurrent
                          ? "font-bold text-brand"
                          : reached
                            ? "font-semibold"
                            : "text-ink-muted"
                      }
                    >
                      {statusLabel(status, booking.service)}
                    </span>
                    {event ? <time className="text-xs text-ink-muted">{event.at}</time> : null}
                  </span>
                </li>
              );
            })}
          </ol>
        </section>
        {booking.service === "survey" && booking.status === "report_ready" ? (
          <Button type="button" block className="mt-4" onClick={() => onReport(farm)}>
            View scan report
          </Button>
        ) : null}
        {booking.service === "spray" && booking.status === "completed" ? (
          <p className="mt-4 rounded-xl bg-leaf-soft p-4 font-semibold text-leaf-ink">
            Spray complete · {booking.areaAcres} acres · {Math.round(booking.areaAcres * 40)} L used
            · {Math.round(booking.areaAcres * 25)} min
          </p>
        ) : null}
        <div className="mt-5 flex flex-wrap gap-2">
          {canCancel ? (
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                onCancel(booking.id);
                onToast("Booking cancelled.");
              }}
            >
              Cancel booking
            </Button>
          ) : null}
          {canCancel ? (
            <Button
              type="button"
              variant="secondary"
              onClick={() => onToast("Create a new booking to choose a different date.")}
            >
              Reschedule
            </Button>
          ) : null}
          {booking.pilot ? (
            <Button
              type="button"
              variant="quiet"
              onClick={() => onToast("Pilot contact details are not available yet.")}
            >
              Call pilot
            </Button>
          ) : null}
          <Button
            type="button"
            variant="quiet"
            onClick={() => onToast("Support contact details are not available yet.")}
          >
            Need help
          </Button>
        </div>
      </Panel>
    </div>
  );
}

function ReportScreen({
  farm,
  report,
  checkedFindingIds,
  onBack,
  onBookSpray,
  onMarkChecked,
  onToast,
}: {
  farm: DemoFarm;
  report?: DemoReport;
  checkedFindingIds: string[];
  onBack: () => void;
  onBookSpray: (findingId: string) => void;
  onMarkChecked: (findingId: string) => void;
  onToast: (message: string) => void;
}) {
  if (!report) {
    return (
      <div className="mx-auto max-w-2xl">
        <button
          type="button"
          onClick={onBack}
          className="mb-4 inline-flex min-h-11 items-center gap-2 font-semibold text-brand"
        >
          <ArrowLeftIcon aria-hidden /> Home
        </button>
        <Panel className="text-center">
          <LeafIcon className="mx-auto size-10 text-brand" aria-hidden />
          <h1 className="mt-3 text-2xl font-bold">No scan report yet</h1>
          <p className="mt-2 text-ink-muted">
            Book a crop scan for {farm.name}. Your report will be available when processing is
            complete.
          </p>
        </Panel>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-11 items-center gap-2 font-semibold text-brand"
      >
        <ArrowLeftIcon aria-hidden /> Back to farm
      </button>
      <section className="rounded-3xl bg-brand p-5 text-white shadow-raised sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-wider text-white/75">
              Crop scan report
            </p>
            <h1 className="mt-1 text-3xl font-bold">{farm.name}</h1>
            <p className="mt-2 text-white/80">
              {farm.crop} · {formatDate(report.scanDate)} · {farm.areaAcres} acres scanned
            </p>
          </div>
          <div className="flex size-24 flex-col items-center justify-center rounded-full border-4 border-white/40 bg-white/10">
            <span className="text-3xl font-bold">
              {report.healthScore}
              {report.healthScoreUnit}
            </span>
            <span className="text-center text-[10px] font-bold uppercase">
              {report.healthScoreLabel}
            </span>
          </div>
        </div>
        <p className="mt-5 text-lg font-semibold leading-7">{report.headline}</p>
        <span className="mt-4 inline-flex rounded-full bg-white/15 px-3 py-1 text-sm font-bold">
          {report.healthLabel}
        </span>
      </section>

      {report.visualizationImage ? (
        <figure className="overflow-hidden rounded-2xl bg-surface shadow-soft">
          <Image
            src={report.visualizationImage}
            alt={`False-colour vegetation-index map inside the outlined ${farm.crop} field, showing areas of different relative vegetation colour.`}
            width={report.visualizationWidth ?? 894}
            height={report.visualizationHeight ?? 618}
            sizes="(max-width: 896px) 100vw, 896px"
            className="h-auto w-full"
          />
          <figcaption className="px-4 py-3 text-sm text-ink-muted">
            Visual field map. Colour zones are approximate and do not provide calibrated index
            values or confirm crop symptoms or their causes.
          </figcaption>
        </figure>
      ) : null}

      <Panel title="Crop health breakdown" icon={<PlantIcon className="size-5" aria-hidden />}>
        <div className="space-y-4">
          {report.breakdown.map((part) => (
            <div key={part.label}>
              <div className="mb-1 flex justify-between gap-2 text-sm">
                <span className="font-semibold">{part.label}</span>
                <span>
                  {report.areaEstimateOnly ? "~" : ""}
                  {part.percent}% · {report.areaEstimateOnly ? "~" : ""}
                  {part.acres} acres
                </span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-field">
                <div
                  className={`h-full rounded-full ${part.label.includes("Higher") ? "bg-leaf" : part.label.includes("Lower") ? "bg-clay" : "bg-sun"}`}
                  style={{ width: `${part.percent}%` }}
                />
              </div>
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs text-ink-muted">
          {report.areaEstimateOnly
            ? "Zone shares are visual estimates for field checking, not measured acres or a diagnosis."
            : `Percentages total 100% and acres total ${report.breakdown.reduce(
                (sum, item) => sum + item.acres,
                0
              )} acres. These estimates are for field planning and are not a diagnosis.`}
        </p>
      </Panel>

      <Panel title="Crop measurements" icon={<PlantIcon className="size-5" aria-hidden />}>
        <div className="grid gap-3 sm:grid-cols-2">
          {report.metrics.map((metric) => (
            <article key={metric.name} className="rounded-xl bg-canvas p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-bold">{metric.name}</h3>
                <span className="text-lg font-bold text-brand">{metric.value}</span>
              </div>
              <p className="mt-1 text-sm text-ink-muted">{metric.plain}</p>
              <p className="mt-3 text-xs">
                <span className="font-bold">Typical range: </span>
                {metric.normal}
              </p>
              <p className="mt-2 text-sm">{metric.meaning}</p>
            </article>
          ))}
        </div>
        <p className="mt-4 text-xs text-ink-muted">
          Readings are estimates for field planning and should be checked in the field. They are not
          a diagnosis.
        </p>
      </Panel>

      <section>
        <SectionTitle
          eyebrow={report.areaEstimateOnly ? "To verify in the field" : "Field observations"}
          title={report.areaEstimateOnly ? "Field checks to consider" : "What we found"}
        />
        <div className="space-y-4">
          {report.findings.map((finding) => {
            const checked = checkedFindingIds.includes(finding.id);
            return (
              <article key={finding.id} className="rounded-2xl bg-surface p-5 shadow-soft">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${severityTone(finding.severity)}`}
                    >
                      {finding.severity}
                    </span>
                    <h3 className="mt-2 text-lg font-bold">{finding.title}</h3>
                  </div>
                  <span className="rounded-lg bg-canvas px-3 py-2 text-sm font-semibold">
                    {report.areaEstimateOnly && finding.areaAcres === 0
                      ? `Area not assessed · ${finding.where}`
                      : `${report.areaEstimateOnly ? "~" : ""}${finding.areaAcres} acres · ${finding.where}`}
                  </span>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <FindingSection title="What it means" text={finding.meaning} />
                  <FindingSection title="How to confirm" text={finding.confirm} />
                  <FindingSection title="What to do" text={finding.action} />
                  <FindingSection title="Risk if ignored" text={finding.risk} />
                </div>
                <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-3">
                  {finding.sprayRelevant ? (
                    <Button type="button" size="sm" onClick={() => onBookSpray(finding.id)}>
                      Book spray for this area
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    size="sm"
                    variant={checked ? "secondary" : "quiet"}
                    onClick={() => onMarkChecked(finding.id)}
                    icon={
                      checked ? (
                        <CheckCircleIcon className="size-5" weight="fill" aria-hidden />
                      ) : undefined
                    }
                  >
                    {checked ? "Checked" : "Mark as checked"}
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <Panel title="What to watch next" icon={<ShieldWarningIcon className="size-5" aria-hidden />}>
        <p>{report.stageAdvice}</p>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-brand-soft p-4">
          <p>
            <span className="block text-xs font-bold uppercase text-ink-muted">
              Suggested next scan
            </span>
            <span className="font-bold">{formatDate(report.nextScanDate)}</span>
          </p>
          <Button
            type="button"
            size="sm"
            onClick={() => onToast("Choose “Book a crop scan” to schedule a follow-up.")}
          >
            Book follow-up scan
          </Button>
        </div>
      </Panel>

      <Panel title="Scan details" icon={<CloudSunIcon className="size-5" aria-hidden />}>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          {Object.entries({
            "Flight date and time": `${formatDate(report.scanDate)} · ${report.scanDetails.time}`,
            Drone: report.scanDetails.drone,
            Sensor: report.scanDetails.sensor,
            "Flight height": report.scanDetails.height,
            "Image resolution": report.scanDetails.resolution,
            "Images captured": String(report.scanDetails.images),
            Pilot: report.scanDetails.pilot,
          }).map(([label, value]) => (
            <div key={label} className="rounded-xl bg-canvas p-3">
              <dt className="text-xs font-bold uppercase text-ink-faint">{label}</dt>
              <dd className="mt-1 font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => onToast("PDF reports are not available yet.")}
          >
            Download PDF
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => onToast("Sharing is not available yet.")}
          >
            Share on WhatsApp
          </Button>
        </div>
      </Panel>

      <p className="rounded-2xl border border-line bg-surface p-4 text-xs leading-5 text-ink-muted">
        {report.disclaimer}
      </p>
    </div>
  );
}

function FindingSection({ title, text }: { title: string; text: string }) {
  return (
    <div>
      <h4 className="text-xs font-bold uppercase tracking-wide text-ink-faint">{title}</h4>
      <p className="mt-1 text-sm leading-6">{text}</p>
    </div>
  );
}

function NotificationsScreen({
  notifications,
  farms,
  onBack,
  onOpen,
  onMarkAllRead,
}: {
  notifications: DemoState["notifications"];
  farms: DemoFarm[];
  onBack: () => void;
  onOpen: (id: string, bookingId?: string) => void;
  onMarkAllRead: () => void;
}) {
  const groups = [
    { title: "Today", items: notifications.filter((item) => item.date === todayDate()) },
    {
      title: "Yesterday",
      items: notifications.filter((item) => item.date === localDateOffset(-1)),
    },
    { title: "Earlier", items: notifications.filter((item) => item.date < localDateOffset(-1)) },
  ].filter((group) => group.items.length);

  return (
    <div className="mx-auto max-w-3xl">
      <button
        type="button"
        onClick={onBack}
        className="mb-4 inline-flex min-h-11 items-center gap-2 font-semibold text-brand"
      >
        <ArrowLeftIcon aria-hidden /> Home
      </button>
      <SectionTitle eyebrow="Updates from your field team" title="Notifications">
        {notifications.some((item) => !item.read) ? (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="min-h-11 px-2 text-sm font-bold text-brand"
          >
            Mark all as read
          </button>
        ) : null}
      </SectionTitle>
      {groups.length ? (
        <div className="space-y-6">
          {groups.map((group) => (
            <section key={group.title}>
              <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-ink-muted">
                {group.title}
              </h2>
              <div className="space-y-2">
                {group.items.map((item) => {
                  const farm = farms.find((candidate) => candidate.id === item.farmId);
                  return (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => onOpen(item.id, item.bookingId)}
                      className={`flex min-h-20 w-full items-start gap-3 rounded-2xl p-4 text-left shadow-soft ${item.read ? "bg-surface" : "bg-brand-soft"}`}
                    >
                      <span className="mt-1 flex size-10 shrink-0 items-center justify-center rounded-full bg-surface text-brand">
                        <BellIcon aria-hidden />
                      </span>
                      <span className="flex-1">
                        <span className="flex items-center gap-2 font-bold">
                          {item.title}
                          {!item.read ? <span className="size-2 rounded-full bg-brand" /> : null}
                        </span>
                        <span className="mt-1 block text-sm text-ink-muted">{item.body}</span>
                        <span className="mt-1 block text-xs text-ink-faint">
                          {farm?.name} · {formatDate(item.date)}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <Panel className="text-center text-ink-muted">You are all caught up.</Panel>
      )}
    </div>
  );
}

function DemoControls({
  bookings,
  onClose,
  onAdvance,
}: {
  bookings: DemoBooking[];
  onClose: () => void;
  onAdvance: (bookingId: string) => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-3 sm:items-center">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="demo-controls-heading"
        className="max-h-[85dvh] w-full max-w-lg overflow-auto rounded-3xl bg-surface p-5 shadow-raised"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-brand">Booking tools</p>
            <h2 id="demo-controls-heading" className="text-xl font-bold">
              Booking updates
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex size-11 items-center justify-center rounded-full bg-field text-xl"
            aria-label="Close booking updates"
          >
            ×
          </button>
        </div>
        <p className="mt-2 text-sm text-ink-muted">
          Update the booking status to reflect the latest progress.
        </p>
        <div className="mt-4 space-y-2">
          {bookings.map((booking) => {
            const next =
              BOOKING_FLOW[booking.service][
                BOOKING_FLOW[booking.service].indexOf(booking.status) + 1
              ];
            return (
              <div
                key={booking.id}
                className="flex items-center justify-between gap-3 rounded-xl bg-canvas p-3"
              >
                <div>
                  <p className="font-bold">
                    {booking.id} · {booking.service === "survey" ? "Survey" : "Spray"}
                  </p>
                  <p className="text-xs text-ink-muted">
                    {statusLabel(booking.status, booking.service)}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  disabled={!next}
                  onClick={() => onAdvance(booking.id)}
                >
                  {next ? `Advance: ${statusLabel(next, booking.service)}` : "Complete"}
                </Button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
