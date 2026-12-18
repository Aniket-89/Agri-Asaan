"use client";

import { useEffect, useState } from "react";

import { Field } from "@/components/ui";

import type { DistrictOption, TehsilOption } from "../places.service";

type Labels = {
  state: string;
  chooseState: string;
  district: string;
  chooseDistrict: string;
  // Only for level "tehsil".
  tehsil?: string;
  chooseTehsil?: string;
  tehsilHint?: string;
  loadingTehsils?: string;
  tehsilsFailed?: string;
};

type TehsilList =
  | { status: "idle" | "loading" | "failed"; tehsils: TehsilOption[] }
  | { status: "ready"; tehsils: TehsilOption[] };

// Tehsils already fetched in this tab, shared by every picker on the page.
const tehsilCache = new Map<string, TehsilOption[]>();

async function fetchTehsils(districtCode: string, signal: AbortSignal) {
  const cached = tehsilCache.get(districtCode);
  if (cached) {
    return cached;
  }
  const response = await fetch(`/api/places/tehsils?district=${encodeURIComponent(districtCode)}`, {
    signal,
  });
  if (!response.ok) {
    throw new Error(`Tehsils request failed (${response.status}).`);
  }
  const { tehsils } = (await response.json()) as { tehsils: TehsilOption[] };
  tehsilCache.set(districtCode, tehsils);
  return tehsils;
}

// State, then that state's districts, then (for level "tehsil") the chosen
// district's tehsils, loaded on demand: all of India has about 7,000
// tehsils, too many to send with every page (ADR 0023). Only the last code
// is submitted: `districtCode` for level "district", `subdistrictCode` for
// level "tehsil".
export function PlacePicker({
  districts,
  level,
  labels,
  className,
  required = true,
}: {
  districts: DistrictOption[];
  level: "district" | "tehsil";
  labels: Labels;
  className: string;
  required?: boolean;
}) {
  const [stateName, setStateName] = useState("");
  const [districtCode, setDistrictCode] = useState("");
  const [tehsilCode, setTehsilCode] = useState("");
  const [tehsilList, setTehsilList] = useState<TehsilList>({ status: "idle", tehsils: [] });

  useEffect(() => {
    if (level !== "tehsil" || !districtCode) {
      return;
    }
    const controller = new AbortController();
    fetchTehsils(districtCode, controller.signal)
      .then((tehsils) => setTehsilList({ status: "ready", tehsils }))
      .catch(() => {
        if (!controller.signal.aborted) {
          setTehsilList({ status: "failed", tehsils: [] });
        }
      });
    return () => controller.abort();
  }, [level, districtCode]);

  const stateNames = [...new Set(districts.map((district) => district.stateName))];
  const stateDistricts = stateName
    ? districts.filter((district) => district.stateName === stateName)
    : districts;

  const districtOptions = stateName
    ? stateDistricts.map((district) => (
        <option key={district.code} value={district.code}>
          {district.name}
        </option>
      ))
    : stateNames.map((name) => (
        <optgroup key={name} label={name}>
          {districts
            .filter((district) => district.stateName === name)
            .map((district) => (
              <option key={district.code} value={district.code}>
                {district.name}
              </option>
            ))}
        </optgroup>
      ));

  const tehsilPlaceholder =
    tehsilList.status === "loading"
      ? labels.loadingTehsils
      : districtCode
        ? labels.chooseTehsil
        : labels.chooseDistrict;

  return (
    <>
      <Field label={labels.state}>
        <select
          className={className}
          value={stateName}
          onChange={(event) => {
            setStateName(event.target.value);
            setDistrictCode("");
            setTehsilCode("");
            setTehsilList({ status: "idle", tehsils: [] });
          }}
        >
          <option value="">{labels.chooseState}</option>
          {stateNames.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </Field>
      <Field label={labels.district}>
        <select
          className={className}
          name={level === "district" ? "districtCode" : undefined}
          required={level === "district" && required}
          value={districtCode}
          onChange={(event) => {
            const code = event.target.value;
            setDistrictCode(code);
            setTehsilCode("");
            setTehsilList({ status: code ? "loading" : "idle", tehsils: [] });
            // Picking a district without a state also fills in the state.
            const district = districts.find((item) => String(item.code) === code);
            if (district && !stateName) {
              setStateName(district.stateName);
            }
          }}
        >
          <option value="" disabled={level === "district"}>
            {labels.chooseDistrict}
          </option>
          {districtOptions}
        </select>
      </Field>
      {level === "tehsil" ? (
        <Field
          label={labels.tehsil}
          hint={tehsilList.status === "failed" ? labels.tehsilsFailed : labels.tehsilHint}
        >
          <select
            className={className}
            name="subdistrictCode"
            required={required}
            value={tehsilCode}
            aria-busy={tehsilList.status === "loading"}
            onChange={(event) => setTehsilCode(event.target.value)}
          >
            <option value="" disabled>
              {tehsilPlaceholder}
            </option>
            {tehsilList.tehsils.map((tehsil) => (
              <option key={tehsil.code} value={tehsil.code}>
                {tehsil.name}
              </option>
            ))}
          </select>
        </Field>
      ) : null}
    </>
  );
}
