import { test } from "node:test";
import assert from "node:assert/strict";
import { visibleModules } from "../app/modules.js";

const SP = { incentive: { workspace: "Fin/IncentiveCalculation" }, pnl: { workspace: "Fin/PnL" } };
const folder = (path) => ({ id: path, folder: {} });

test("tab lớn: mở được thư mục nào thì thấy tab đó, Công nợ luôn có, giữ đúng thứ tự", async () => {
  const asked = [];
  const both = await visibleModules(SP, async (p) => { asked.push(p); return folder(p); });
  assert.deepEqual(both, ["debtor", "incentive", "pnl"]);
  assert.deepEqual(asked.sort(), ["Fin/IncentiveCalculation", "Fin/PnL"]);
  assert.deepEqual(await visibleModules(SP, async (p) => (p.endsWith("PnL") ? folder(p) : null)), ["debtor", "pnl"]);
  assert.deepEqual(await visibleModules(SP, async () => null), ["debtor"]);
});

test("tab lớn: lỗi mạng, mục không phải thư mục, hay thiếu cấu hình thì ẩn tab", async () => {
  const flaky = async (p) => { if (p.endsWith("PnL")) throw Object.assign(new Error("503"), { status: 503 }); return folder(p); };
  assert.deepEqual(await visibleModules(SP, flaky), ["debtor", "incentive"]);
  assert.deepEqual(await visibleModules(SP, async (p) => ({ id: p, file: {} })), ["debtor"]);
  assert.deepEqual(await visibleModules({ incentive: SP.incentive }, async (p) => folder(p)), ["debtor", "incentive"]);
  assert.deepEqual(await visibleModules(undefined, async (p) => folder(p)), ["debtor"]);
});
