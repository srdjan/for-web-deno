import { type LocaleOptions, updateTimeLocaleOptions } from "@revolt/i18n";

import { State } from "..";

import { AbstractStore } from ".";

export type TypeLocale = {
  options: LocaleOptions;
};

export class Locale extends AbstractStore<"locale", TypeLocale> {
  constructor(state: State) {
    super(state, "locale");
  }

  hydrate(): void {
    updateTimeLocaleOptions(this.get().options);
  }

  default(): TypeLocale {
    return { options: {} };
  }

  clean(input: Partial<TypeLocale>): TypeLocale {
    const options: LocaleOptions = {};
    if (typeof input.options?.dateFormat === "string") {
      options.dateFormat = input.options.dateFormat;
    }
    if (typeof input.options?.timeFormat === "string") {
      options.timeFormat = input.options.timeFormat;
    }
    return { options };
  }

  setDateFormat(dateFormat: string): void {
    this.set("options", "dateFormat", dateFormat);
    updateTimeLocaleOptions({ dateFormat });
  }

  setTimeFormat(timeFormat: string): void {
    this.set("options", "timeFormat", timeFormat);
    updateTimeLocaleOptions({ timeFormat });
  }
}
