import { createSignal } from "solid-js";

import dayjs from "dayjs";
import locale_en_GB from "dayjs/esm/locale/en-gb.js";
import advancedFormat from "dayjs/plugin/advancedFormat";
import calendar from "dayjs/plugin/calendar";
import localizedFormat from "dayjs/plugin/localizedFormat";
import relativeTime from "dayjs/plugin/relativeTime";
import updateLocale from "dayjs/plugin/updateLocale";

dayjs.extend(calendar);
dayjs.extend(localizedFormat);
dayjs.extend(relativeTime);
dayjs.extend(advancedFormat);
dayjs.extend(updateLocale);

export interface LocaleOptions {
  dateFormat?: string;
  timeFormat?: string;
}

const CALENDAR_FORMATS = {
  lastDay: "[Yesterday at] LT",
  sameDay: "[Today at] LT",
  nextDay: "[Tomorrow at] LT",
  lastWeek: "[Last] dddd [at] LT",
  nextWeek: "dddd [at] LT",
  sameElse: "L",
};

const baseLocale: ILocale = {
  ...locale_en_GB,
  calendar: CALENDAR_FORMATS,
} as ILocale;

const [timeLocale, setTimeLocale] = createSignal<[string, ILocale]>([
  "en-gb",
  baseLocale,
]);

export { dayjs, timeLocale };

export function updateTimeLocaleOptions(
  options: LocaleOptions,
  target?: string,
  useLocale?: ILocale,
) {
  const [currentTarget, currentLocale] = timeLocale();
  target = target ?? currentTarget;
  useLocale = useLocale ?? currentLocale;

  const locale: ILocale = {
    ...useLocale,
    formats: {
      ...useLocale.formats,
      L: options.dateFormat ?? useLocale.formats.L,
      LT: options.timeFormat ?? useLocale.formats.LT,
    },
  };

  setTimeLocale([target, locale]);
}

export function initTime() {
  updateTimeLocaleOptions({}, "en-gb", baseLocale);
}

export function useTime() {
  return (date?: dayjs.ConfigType) => dayjs(date).locale(...timeLocale());
}
