"use client";

import {
  createElement,
  useMemo,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { InviteContent, InviteTemplateMeta } from "@/types/invite.types";
import { getInviteTemplateComponent } from "@/lib/invite/registry";
import { withVisitorDetails } from "@/lib/invite/sample-couple";

const RIBBON_HEIGHT = 46;

interface PreviewShellProps {
  meta: InviteTemplateMeta;
  /** The content shown before the visitor types anything */
  sample: InviteContent;
}

/**
 * Wraps any new design in a preview: a ribbon that says this is a preview,
 * and a small panel where a visitor can see the design with their own names.
 * What they type stays in this browser tab. It is never saved, sent, or put
 * in the page address.
 */
export default function PreviewShell({ meta, sample }: PreviewShellProps) {
  const template = getInviteTemplateComponent(meta.slug);

  const [panelOpen, setPanelOpen] = useState(false);
  const [details, setDetails] = useState({ name1: "", name2: "", date: "" });
  const [draft, setDraft] = useState(details);
  const [replay, setReplay] = useState(0);

  const content = useMemo(
    () => withVisitorDetails(sample, details),
    [sample, details],
  );
  const personalised = Boolean(details.name1 || details.name2 || details.date);

  const apply = (e: FormEvent) => {
    e.preventDefault();
    setDetails(draft);
    setPanelOpen(false);
    setReplay((n) => n + 1);
    window.scrollTo({ top: 0 });
  };

  const reset = () => {
    const empty = { name1: "", name2: "", date: "" };
    setDraft(empty);
    setDetails(empty);
    setPanelOpen(false);
    setReplay((n) => n + 1);
    window.scrollTo({ top: 0 });
  };

  if (!template) return null;

  const frameStyle = {
    "--preview-offset": `${RIBBON_HEIGHT}px`,
    paddingTop: RIBBON_HEIGHT,
  } as CSSProperties;

  return (
    <div style={frameStyle}>
      <div style={ribbon}>
        <div style={ribbonLeft}>
          <span style={tag}>Preview</span>
          <span style={ribbonName}>
            {meta.name}
            {personalised ? " · your names" : " · sample"}
          </span>
        </div>
        <button
          type="button"
          style={ribbonButton}
          onClick={() => {
            setDraft(details);
            setPanelOpen(true);
          }}
        >
          Try with your names
        </button>
      </div>

      {createElement(template, { key: replay, content })}

      <AnimatePresence>
        {panelOpen ? (
          <motion.div
            style={backdrop}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setPanelOpen(false)}
          >
            <motion.form
              style={panel}
              role="dialog"
              aria-modal="true"
              aria-label="Try this design with your names"
              initial={{ y: 60, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 60, opacity: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={apply}
            >
              <h2 style={panelTitle}>See it with your names</h2>
              <p style={panelLead}>{meta.tagline}</p>
              <p style={privacy}>
                What you type stays on this device. Nothing is saved or sent.
              </p>

              <label style={label}>
                Your name
                <input
                  style={input}
                  value={draft.name1}
                  onChange={(e) => setDraft({ ...draft, name1: e.target.value })}
                  maxLength={30}
                  placeholder={sample.coupleName1}
                  autoComplete="off"
                />
              </label>
              <label style={label}>
                Your partner&apos;s name
                <input
                  style={input}
                  value={draft.name2}
                  onChange={(e) => setDraft({ ...draft, name2: e.target.value })}
                  maxLength={30}
                  placeholder={sample.coupleName2}
                  autoComplete="off"
                />
              </label>
              <label style={label}>
                Wedding date
                <input
                  style={input}
                  type="date"
                  value={draft.date}
                  onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                />
              </label>

              <button type="submit" style={primary}>
                Show my preview
              </button>
              <div style={panelFoot}>
                <button type="button" style={quiet} onClick={reset}>
                  Back to the sample couple
                </button>
                <button type="button" style={quiet} onClick={() => setPanelOpen(false)}>
                  Close
                </button>
              </div>
            </motion.form>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

/* The ribbon and panel belong to the site, not to any one design,
   so they are kept plain and the same everywhere. */

const sans = "var(--font-inter), system-ui, sans-serif";

const ribbon: CSSProperties = {
  position: "fixed",
  zIndex: 70,
  top: 0,
  left: 0,
  right: 0,
  height: RIBBON_HEIGHT,
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 12,
  padding: "0 12px 0 14px",
  background: "rgba(12, 10, 9, 0.92)",
  borderBottom: "1px solid rgba(255, 255, 255, 0.12)",
  color: "#fff",
  fontFamily: sans,
  fontSize: 13,
  backdropFilter: "blur(8px)",
};

const ribbonLeft: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 10,
  minWidth: 0,
};

const tag: CSSProperties = {
  flex: "none",
  padding: "3px 8px",
  borderRadius: 4,
  background: "#fff",
  color: "#0c0a09",
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: "0.08em",
  textTransform: "uppercase",
};

const ribbonName: CSSProperties = {
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
  color: "rgba(255, 255, 255, 0.82)",
};

const ribbonButton: CSSProperties = {
  flex: "none",
  height: 32,
  padding: "0 14px",
  border: "1px solid rgba(255, 255, 255, 0.5)",
  borderRadius: 999,
  background: "transparent",
  color: "#fff",
  fontFamily: sans,
  fontSize: 13,
  fontWeight: 600,
  cursor: "pointer",
};

const backdrop: CSSProperties = {
  position: "fixed",
  zIndex: 90,
  inset: 0,
  display: "flex",
  alignItems: "flex-end",
  justifyContent: "center",
  background: "rgba(0, 0, 0, 0.6)",
};

const panel: CSSProperties = {
  width: "min(100%, 460px)",
  maxHeight: "92svh",
  overflowY: "auto",
  margin: "0 auto",
  padding: "26px 22px 22px",
  borderRadius: "18px 18px 0 0",
  background: "#fff",
  color: "#1c1917",
  fontFamily: sans,
};

const panelTitle: CSSProperties = {
  margin: 0,
  fontSize: 22,
  fontWeight: 700,
  lineHeight: 1.2,
};

const panelLead: CSSProperties = {
  margin: "8px 0 6px",
  fontSize: 14,
  lineHeight: 1.5,
  color: "#57534e",
};

const label: CSSProperties = {
  display: "block",
  marginTop: 14,
  fontSize: 13,
  fontWeight: 600,
  color: "#44403c",
};

const input: CSSProperties = {
  display: "block",
  width: "100%",
  height: 48,
  marginTop: 6,
  padding: "0 14px",
  border: "1px solid #d6d3d1",
  borderRadius: 10,
  background: "#fff",
  color: "#1c1917",
  fontFamily: sans,
  fontSize: 16,
};

const primary: CSSProperties = {
  width: "100%",
  height: 52,
  marginTop: 22,
  border: 0,
  borderRadius: 12,
  background: "#1c1917",
  color: "#fff",
  fontFamily: sans,
  fontSize: 16,
  fontWeight: 700,
  cursor: "pointer",
};

const panelFoot: CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  gap: 12,
  marginTop: 12,
};

const quiet: CSSProperties = {
  padding: "8px 2px",
  border: 0,
  background: "none",
  color: "#57534e",
  fontFamily: sans,
  fontSize: 14,
  textDecoration: "underline",
  textUnderlineOffset: 3,
  cursor: "pointer",
};

const privacy: CSSProperties = {
  margin: "0 0 14px",
  fontSize: 12,
  color: "#78716c",
};
