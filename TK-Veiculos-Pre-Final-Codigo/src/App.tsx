import { useState } from "react";
import {
  LayoutDashboard,
  MessagesSquare,
  CalendarClock,
  CarFront,
  Wallet,
  ChartNoAxesCombined,
  Plug,
  ArrowUpRight,
  PanelLeftClose,
  Menu,
  Info,
  Command,
} from "lucide-react";
import { useStore } from "./store";
import type { Route } from "./domain/types";
import { needsReply, overdue } from "./domain/logic";
import { Dashboard, FollowUps, Connections } from "./pages/Overview";
import { Inbox } from "./pages/Inbox";
import { Stock, Finance, Showroom } from "./pages/Vehicles";
import { Fipe } from "./pages/Fipe";
import { Modal } from "./components/ui";
const NAV = [
  ["visao", "Visão geral", LayoutDashboard],
  ["atendimento", "Atendimento", MessagesSquare],
  ["retornos", "Retornos", CalendarClock],
  ["estoque", "Estoque", CarFront],
  ["financeiro", "Financeiro", Wallet],
  ["fipe", "Consulta FIPE", ChartNoAxesCombined],
  ["conexoes", "Conexões", Plug],
] as const;
export default function App() {
  const { route, navigate, state, now } = useStore();
  const [menu, setMenu] = useState(false),
    [about, setAbout] = useState(false);
  const pending = state.leads.filter(needsReply).length;
  const due = state.leads.filter((l) => overdue(l, now)).length;
  const pages: Record<Route, React.ReactNode> = {
    visao: <Dashboard />,
    atendimento: <Inbox />,
    retornos: <FollowUps />,
    estoque: <Stock />,
    financeiro: <Finance />,
    fipe: <Fipe />,
    conexoes: <Connections />,
    vitrine: <Showroom />,
  };
  return (
    <>
      <a className="skip-link" href="#main">
        Pular para conteúdo
      </a>
      <div className="demo-strip">
        <span>
          <span className="demo-label">DEMONSTRAÇÃO</span> Dados fictícios ·
          WhatsApp desconectado
        </span>
        <button onClick={() => setAbout(true)}>
          Sobre a prévia <Info size={13} />
        </button>
      </div>
      <div className={`app-shell ${route === "vitrine" ? "public-view" : ""}`}>
        <aside className={`sidebar ${menu ? "mobile-open" : ""}`}>
          <a href="#/visao" className="brand">
            <span className="logo">
              <img src="/assets/tk-logo.jpg" alt="TK Veículos" />
            </span>
            <span>
              <b>TK VEÍCULOS</b>
              <small>Central da loja</small>
            </span>
          </a>
          <div className="workspace-label">ESPAÇO DE TRABALHO</div>
          <nav aria-label="Navegação principal">
            {NAV.map(([id, label, Icon], i) => (
              <button
                key={id}
                className={`nav-item ${route === id ? "active" : ""}`}
                onClick={() => {
                  navigate(id);
                  setMenu(false);
                }}
              >
                <Icon size={19} />
                <span>{label}</span>
                {i === 1 && pending > 0 && <em>{pending}</em>}
                {i === 2 && due > 0 && <em>{due}</em>}
              </button>
            ))}
          </nav>
          <div className="sidebar-bottom">
            <div className="team-marks">
              <span>R</span>
              <span>C</span>
              <span>B</span>
            </div>
            <p>
              Equipe comercial<small>3 vendedores de demonstração</small>
            </p>
            <button
              className="sidebar-public"
              onClick={() => navigate("vitrine")}
            >
              Abrir vitrine <ArrowUpRight size={16} />
            </button>
            <div className="account">
              <span>TK</span>
              <div>
                <b>Visão do gestor</b>
                <small>Ambiente de apresentação</small>
              </div>
            </div>
          </div>
          <button
            className="close-menu"
            aria-label="Fechar menu"
            onClick={() => setMenu(false)}
          >
            <PanelLeftClose />
          </button>
        </aside>
        {menu && (
          <button
            className="menu-backdrop"
            aria-label="Fechar menu"
            onClick={() => setMenu(false)}
          />
        )}
        <div className="workspace">
          <header className="topbar">
            <div>
              <button
                className="icon-btn menu-button"
                aria-label="Abrir menu"
                onClick={() => setMenu(true)}
              >
                <Menu />
              </button>
              <span className="breadcrumb">
                Gestão <span>/</span>{" "}
                <strong>
                  {route === "vitrine"
                    ? "Vitrine"
                    : NAV.find((n) => n[0] === route)?.[1]}
                </strong>
              </span>
            </div>
            <div className="topbar-right">
              <span className="today">
                {new Date(now).toLocaleDateString("pt-BR", {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                })}
              </span>
              <button
                className="btn small"
                onClick={() =>
                  navigate(route === "vitrine" ? "visao" : "vitrine")
                }
              >
                {route === "vitrine" ? "Voltar à gestão" : "Ver vitrine"}
                <ArrowUpRight size={16} />
              </button>
              <span className="user-avatar">TK</span>
            </div>
          </header>
          <main
            id="main"
            className={
              route === "atendimento"
                ? "main inbox-main"
                : route === "vitrine"
                  ? "main showroom-main"
                  : "main"
            }
          >
            {pages[route]}
          </main>
        </div>
      </div>
      <nav className="mobile-bottom" aria-label="Atalhos móveis">
        {NAV.slice(0, 3).map(([id, label, Icon]) => (
          <button
            key={id}
            className={route === id ? "active" : ""}
            onClick={() => navigate(id)}
          >
            <Icon size={20} />
            <span>{label}</span>
          </button>
        ))}
        <button onClick={() => setMenu(true)}>
          <Menu size={20} />
          <span>Mais</span>
        </button>
      </nav>
      {about && (
        <Modal
          title="Uma prévia para validar com a TK"
          onClose={() => setAbout(false)}
        >
          <p>
            Explore o atendimento, os retornos, o estoque e o financeiro com
            dados fictícios.
          </p>
          <ul className="about-list">
            <li>
              As mensagens são simulações locais. Não existe envio nem
              recebimento real de WhatsApp.
            </li>
            <li>
              O assistente prepara sugestões por regras e dados do estoque. Não
              há um modelo de IA conectado.
            </li>
            <li>
              A consulta FIPE usa um serviço externo real, com data de
              referência e identificação do provedor.
            </li>
            <li>
              As alterações ficam neste navegador. Login, permissões e banco
              compartilhado são etapas de implantação.
            </li>
          </ul>
          <div className="note">
            <Command size={18} />
            <p>
              Para apresentar novamente, restaure a demonstração em Conexões.
            </p>
          </div>
        </Modal>
      )}
    </>
  );
}
