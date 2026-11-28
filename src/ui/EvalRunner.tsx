import { useState } from "react";
import { EVAL_CASES, scoreCase } from "../domain/eval-cases";
import { redact } from "../domain/redact";
import type { InferenceRoute, TriageResult } from "../domain/types";
import {
  CLOUD_TIMEOUT_MS,
  PRIMARY_CLOUD_TIMEOUT_MS,
  models,
  withCloudFallback,
} from "../firebase/models";
import { runFirstPassScan } from "../firebase/scan";

// The 12-case evaluation runner, reached at `?eval=1` and linked nowhere.
//
// It runs the cases one at a time on purpose: the point of the suite is to
// measure the prompt the way a user meets it, and a case that throws is
// reported as a failure rather than stopping the run (the scan has already
// retried once by then).

type EvalMode = "local" | "cloud";

interface Row {
  id: string;
  pass: boolean;
  reasons: string[];
  findings: number;
  verified: number;
  risk?: TriageResult["overallRisk"];
  route?: InferenceRoute;
  durationMs?: number;
}

export interface EvalRunnerProps {
  onBack?: () => void;
}

const CLOUD_CASE_DELAY_MS = 3_000;
const RATE_LIMIT_RETRY_DELAY_MS = 25_000;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientRateLimit(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  if (/limit:\s*0\b/i.test(message)) return false;
  return /429|exceeded your current quota|rate limit/i.test(message);
}

export function EvalRunner({ onBack }: EvalRunnerProps) {
  const [rows, setRows] = useState<Row[]>([]);
  const [current, setCurrent] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [runMode, setRunMode] = useState<EvalMode | null>(null);

  async function run(mode: EvalMode) {
    setBusy(true);
    setRunMode(mode);
    setRows([]);
    const done: Row[] = [];

    for (let i = 0; i < EVAL_CASES.length; i++) {
      const testCase = EVAL_CASES[i];
      setCurrent(testCase.id);

      const executeCase = () => {
        if (mode === "local") {
          return runFirstPassScan(
            testCase.text,
            (prompt) => models.local.generateContent(prompt),
            (prompt) => models.localSlim.generateContent(prompt),
          );
        }

        const { redactedText } = redact(testCase.text);
        return runFirstPassScan(
          redactedText,
          (prompt) =>
            withCloudFallback(
              "cloudTriage",
              () => models.cloudTriage.generateContent(prompt, { timeout: PRIMARY_CLOUD_TIMEOUT_MS }),
              () => models.cloudTriageFallback.generateContent(prompt, { timeout: CLOUD_TIMEOUT_MS }),
            ),
          (prompt) => models.cloudTriageFallback.generateContent(prompt, { timeout: CLOUD_TIMEOUT_MS }),
        );
      };

      try {
        let envelope;
        try {
          envelope = await executeCase();
        } catch (firstError) {
          if (mode === "cloud" && isTransientRateLimit(firstError)) {
            await sleep(RATE_LIMIT_RETRY_DELAY_MS);
            envelope = await executeCase();
          } else {
            throw firstError;
          }
        }

        const score = scoreCase(testCase, envelope.data);
        done.push({
          id: testCase.id,
          pass: score.pass,
          reasons: score.reasons,
          findings: envelope.data.findings.length,
          verified: envelope.data.findings.filter((f) => f.quoteVerified).length,
          risk: envelope.data.overallRisk,
          route: envelope.route,
          durationMs: envelope.durationMs,
        });
      } catch (error) {
        done.push({
          id: testCase.id,
          pass: false,
          reasons: [error instanceof Error ? error.message : "Unknown error"],
          findings: 0,
          verified: 0,
        });
      }

      // Show each result as it lands: a full run takes a few minutes.
      setRows([...done]);

      if (mode === "cloud" && i < EVAL_CASES.length - 1) {
        await sleep(CLOUD_CASE_DELAY_MS);
      }
    }

    setCurrent(null);
    setBusy(false);
  }

  const passed = rows.filter((row) => row.pass).length;
  const findings = rows.reduce((sum, row) => sum + row.findings, 0);
  const verified = rows.reduce((sum, row) => sum + row.verified, 0);
  const verifiedPct = findings === 0 ? 0 : Math.round((verified / findings) * 100);
  const modeLabel = runMode === "cloud" ? "Cloud (redacted)" : "On-device";

  return (
    <section className="eval-runner">
      <div className="bar">
        <h2>12-case evaluation</h2>
        <div>
          <button className="primary" onClick={() => void run("local")} disabled={busy}>
            {busy && runMode === "local" ? "Running on device…" : "Run the 12 cases on this device"}
          </button>
          <button onClick={() => void run("cloud")} disabled={busy}>
            {busy && runMode === "cloud" ? "Running in cloud…" : "Run the 12 cases in cloud (redacted)"}
          </button>
          {onBack && (
            <button onClick={onBack} disabled={busy}>
              Back
            </button>
          )}
        </div>
      </div>

      <p className="hint">
        Target: at least 10 of 12 pass, with at least 80% of quotes verified. Tune `SYSTEM_PROMPT_TRIAGE` only.
      </p>

      {current && <p className="hint">Running {current} ({modeLabel})…</p>}

      {rows.length > 0 && (
        <>
          <p>
            <strong>
              {modeLabel}: {passed}/{EVAL_CASES.length} pass
            </strong>{" "}
            — {verifiedPct}% of quotes verified ({verified}/{findings}).
          </p>

          <table>
            <thead>
              <tr>
                <th>Case</th>
                <th>Result</th>
                <th>Risk</th>
                <th>Route</th>
                <th>Time</th>
                <th>Verified</th>
                <th>Why</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>{row.id}</td>
                  <td className={row.pass ? undefined : "error"}>{row.pass ? "pass" : "fail"}</td>
                  <td>{row.risk ?? "—"}</td>
                  <td>{row.route ?? "—"}</td>
                  <td>{row.durationMs !== undefined ? `${row.durationMs} ms` : "—"}</td>
                  <td>
                    {row.verified}/{row.findings}
                  </td>
                  <td>{row.reasons.join("; ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}

export default EvalRunner;
