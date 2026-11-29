// A native <input type="date"> for the web build, where
// @react-native-community/datetimepicker renders nothing.
import React from "react";

type Props = {
  value: Date;
  maximumDate?: Date;
  onChange: (d: Date) => void;
  dark?: boolean;
};

const toYmd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export default function WebDateInput({ value, maximumDate, onChange, dark }: Props) {
  return React.createElement("input", {
    type: "date",
    value: toYmd(value),
    max: maximumDate ? toYmd(maximumDate) : undefined,
    "aria-label": "Trade date",
    onChange: (e: any) => {
      const [y, m, d] = String(e.target.value).split("-").map(Number);
      if (y && m && d) onChange(new Date(y, m - 1, d, 12));
    },
    style: {
      fontSize: 18,
      padding: "12px 24px",
      borderRadius: 999,
      border: `1px solid ${dark ? "#666666" : "#D9D9D9"}`,
      background: "transparent",
      color: dark ? "#ffffff" : "#353535",
      colorScheme: dark ? "dark" : "light",
      fontFamily: "inherit",
    },
  });
}
