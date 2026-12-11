import { useState } from "react";

export default function PasswordField({ id, label, hint, ...inputProps }) {
  const [show, setShow] = useState(false);
  return (
    <>
      <label htmlFor={id}>{label}</label>
      <div className="pw">
        <input id={id} type={show ? "text" : "password"} {...inputProps} />
        <button type="button" className="pw-toggle" onClick={() => setShow(!show)} aria-pressed={show}>
          {show ? "Hide" : "Show"}
        </button>
      </div>
      {hint && <p className="meta field-hint">{hint}</p>}
    </>
  );
}
