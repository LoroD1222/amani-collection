import { Detail, Cover } from "@/components/Detail";
import { Action } from "@/components/Media";
import { whatsApp } from "@/components/content";
import { details } from "@/components/routes";
export const metadata = details("not-found");
export default function Missing() {
  return (
    <Detail id="not-found">
      <Cover title="Lost?" cutout="gnu-cut">
        <p className="lead">
          <span className="error-status">404 · Page not found</span>
          This page has wandered off
        </p>
        <div className="duo">
          <Action href="/">Back to the home page</Action>
          <Action href={whatsApp} chat tone="light">
            Ask us instead
          </Action>
        </div>
      </Cover>
    </Detail>
  );
}
