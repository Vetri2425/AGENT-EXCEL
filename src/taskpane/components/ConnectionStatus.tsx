import React from "react";

interface ConnectionTest {
  status: "idle" | "testing" | "ok" | "error";
  models?: string[];
  error?: string;
}

interface Props {
  test: ConnectionTest;
}

export default function ConnectionStatus({ test }: Props) {
  if (test.status === "idle") return null;

  return (
    <div className={`connection-status ${test.status}`}>
      {test.status === "testing" && <span>Testing connection...</span>}
      {test.status === "ok" && (
        <div>
          <span className="status-ok">Connected</span>
          {test.models && test.models.length > 0 && (
            <div className="model-list">
              Available models: {test.models.slice(0, 10).join(", ")}
              {test.models.length > 10 && ` (+${test.models.length - 10} more)`}
            </div>
          )}
        </div>
      )}
      {test.status === "error" && (
        <div>
          <span className="status-error">Connection failed</span>
          <p className="error-detail">{test.error}</p>
        </div>
      )}
    </div>
  );
}