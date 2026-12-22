import { Brand } from "./Brand"
import { shell } from "../styles/classes"

export function SiteFooter() {
  return (<>
    <footer className="border-t border-line bg-white"><div className={`${shell} flex flex-wrap items-center justify-between gap-3 py-5`}><Brand /><p className="text-sm text-muted">A good stay in every season. <span className="ml-1">© {new Date().getFullYear()} Air Visitor</span></p></div></footer>
  </>)
}
