import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { State, Lead, Route } from "./domain/types";
import { createSeed, loadState, STORE_KEY } from "./domain/seed";
interface Store {
  state: State;
  now: number;
  update: (fn: (s: State) => void) => void;
  editLead: (id: string, fn: (l: Lead) => Lead) => void;
  notify: (text: string) => void;
  reset: () => void;
  route: Route;
  navigate: (route: Route, id?: string) => void;
  selected: string;
  select: (id: string) => void;
}
const Context = createContext<Store | null>(null);
const routeFromHash = (): Route => {
  const r = location.hash.replace("#/", "");
  const aliases: Record<string, Route> = {
    operacao: "estoque",
    financeiro: "financeiro",
  };
  return (
    aliases[r] ||
    ([
      "visao",
      "atendimento",
      "retornos",
      "estoque",
      "fipe",
      "conexoes",
      "vitrine",
    ].includes(r)
      ? (r as Route)
      : "visao")
  );
};
export function StoreProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState(() => {
    try {
      return localStorage.getItem(STORE_KEY);
    } catch {
      return null;
    }
  });
  const [state, setState] = useState(loadState),
    [now, setNow] = useState(Date.now()),
    [toast, setToast] = useState(""),
    [route, setRoute] = useState<Route>(routeFromHash),
    [selected, select] = useState("");
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 15000);
    const h = () => {
      setRoute(routeFromHash());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", h);
    return () => {
      clearInterval(t);
      window.removeEventListener("hashchange", h);
    };
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 4500);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    const sync = (e: StorageEvent) => {
      if (e.key === STORE_KEY && e.newValue) {
        try {
          const next = JSON.parse(e.newValue);
          if (
            next.version === 2 &&
            Array.isArray(next.leads) &&
            Array.isArray(next.vehicles)
          ) {
            setSaved(e.newValue);
            setState(next);
            setToast("Demonstração atualizada em outra aba.");
          }
        } catch {
          /* Keep current state. */
        }
      }
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const update = (fn: (s: State) => void) => {
    const next = structuredClone(state);
    fn(next);
    const serialized = JSON.stringify(next);
    try {
      if (localStorage.getItem(STORE_KEY) === saved) {
        localStorage.setItem(STORE_KEY, serialized);
        setSaved(serialized);
        setState(next);
        return;
      }
    } catch {
      throw new Error(
        "Não foi possível salvar no navegador. Confira o espaço e as permissões.",
      );
    }
    throw new Error(
      "Dados atualizados em outra aba. Confira os dados e tente novamente.",
    );
  };
  const navigate = (r: Route, id?: string) => {
    if (id) select(id);
    location.hash = "/" + r;
    setRoute(r);
  };
  return (
    <Context.Provider
      value={{
        state,
        now,
        update,
        editLead: (id, fn) =>
          update((s) => {
            s.leads = s.leads.map((l) => (l.id === id ? fn(l) : l));
          }),
        notify: setToast,
        reset: () => {
          const seed = createSeed();
          const serialized = JSON.stringify(seed);
          localStorage.setItem(STORE_KEY, serialized);
          setSaved(serialized);
          setState(seed);
          select("");
          setToast("Demonstração restaurada.");
        },
        route,
        navigate,
        selected,
        select,
      }}
    >
      {children}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </Context.Provider>
  );
}
export function useStore() {
  const value = useContext(Context);
  if (!value) throw new Error("Store ausente");
  return value;
}
