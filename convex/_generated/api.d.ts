/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as budget from "../budget.js";
import type * as households from "../households.js";
import type * as lib_access from "../lib/access.js";
import type * as lib_budgetRules from "../lib/budgetRules.js";
import type * as lib_householdRules from "../lib/householdRules.js";
import type * as lib_money from "../lib/money.js";
import type * as lib_presets from "../lib/presets.js";
import type * as onboarding from "../onboarding.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  budget: typeof budget;
  households: typeof households;
  "lib/access": typeof lib_access;
  "lib/budgetRules": typeof lib_budgetRules;
  "lib/householdRules": typeof lib_householdRules;
  "lib/money": typeof lib_money;
  "lib/presets": typeof lib_presets;
  onboarding: typeof onboarding;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
