import sys
from datetime import date
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(RAIZ / "src"), str(RAIZ / "apps" / "api" / "src")]

from fastapi.testclient import TestClient

from canavis_api.composicao import create_app
from canavis_api.settings import Settings

DESTINO = RAIZ / "docs" / "entrega-etapa3" / "tabela-3.2-cenarios.md"
ROTULO = {"base": "Base", "alt1": "Alt. 1", "alt2": "Alt. 2"}


def numero(valor: float, casas: int = 2) -> str:
    return f"{valor:,.{casas}f}".replace(",", "_").replace(".", ",").replace("_", ".")


def sinal(valor: float, casas: int = 2) -> str:
    return ("+" if valor > 0 else "") + numero(valor, casas)


def data_br(iso: str) -> str:
    return date.fromisoformat(iso).strftime("%d/%m/%Y")


def implicacao_meta(item: dict, simulacao: dict) -> str:
    if item["id"] == "alt2":
        if item["meta_t_ha"] <= simulacao["produtividade_t_ha"] + 1e-9:
            return "O pico serve de teto de referência, não de meta de rotina."
        return "A meta exige superar o ano mais forte da própria série."
    if item["id"] == "alt1":
        return "A média das UFs serve de contexto, não de meta para a Paraíba."
    if item["distancia_t_ha"] >= 0:
        return "A meta do grupo é de manutenção: a conversa é sustentar o nível atual."
    return "A meta do grupo pede recuperação: a conversa é onde está a diferença."


def implicacao_preco(item: dict) -> str:
    if item["id"] == "base":
        return "Referência de contexto para a leitura dos demais cenários."
    if item["variacao_base_pct"] > 0:
        return "Leitura de sensibilidade: o contexto ficaria mais favorável ao açúcar em reais."
    return "Sinaliza quando o contexto deixa de favorecer o açúcar; vira pergunta para o comercial."


def gerar() -> str:
    settings = Settings(
        data_dir=RAIZ / "data" / "processed",
        static_dir=RAIZ / "apps" / "web" / "dist",
        external_dir=RAIZ / "data" / "external",
        catalog_file=RAIZ / "config" / "indicadores.yaml",
        regras_file=RAIZ / "config" / "regras.yaml",
    )
    resposta = TestClient(create_app(settings)).get(
        "/api/v1/cenarios/simular", params={"uf": "PB", "ref": "grupo"}
    )
    resposta.raise_for_status()
    s = resposta.json()
    linhas = [
        "# Tabela 3.2 — Cenários de leitura",
        "",
        "Gerada por `python scripts/gerar_tabela_32.py` a partir de `/api/v1/cenarios/simular`.",
        "Não há projeção de produtividade. Os parâmetros são hipóteses de leitura.",
        "",
        f"Recorte: {s['territorio']}, {s['ano']}, produtividade de "
        f"{numero(s['produtividade_t_ha'])} t/ha (IBGE PAM). "
        f"Janela dos anos atingidos: {s['inicio_janela']} a {s['fim_janela']}.",
        "Persona: Ricardo, gerente agrícola de usina na Paraíba.",
        "",
        "## P1. Meta de produtividade (t/ha)",
        "",
        "| Cenário | Valor do parâmetro | O que muda | Leitura e implicação para a persona |",
        "|---|---|---|---|",
    ]
    for item in s["metas"]:
        leitura = " ".join((item["leitura"]["texto"], *item["leitura"]["limitacoes"]))
        linhas.append(
            f"| {ROTULO[item['id']]} (P1) | {numero(item['meta_t_ha'])} t/ha ({item['rotulo']}) "
            f"| Distância: {sinal(item['distancia_t_ha'])} t/ha "
            f"({sinal(item['distancia_pct'], 1)}%); atingida em {item['anos_atingidos']} de "
            f"{item['anos_total']} anos "
            f"| {leitura} {implicacao_meta(item, s)} |"
        )
    if s["precos"]:
        linhas += [
            "",
            "## P2. Açúcar em reais (ICE × câmbio)",
            "",
            f"Base: último dia com ICE e PTAX em comum, {data_br(s['data_preco'])}. "
            "R$/t = ICE (US¢/lb) × 22,0462 × câmbio. É conversão aritmética, não é previsão.",
            "",
            "| Cenário | Valor do parâmetro | O que muda | Leitura e implicação para a persona |",
            "|---|---|---|---|",
        ]
        for item in s["precos"]:
            reais = f"R$ {numero(item['reais_por_t'], 0)}/t"
            if item["variacao_base_pct"] is not None:
                variacao = f"{reais}, {sinal(item['variacao_base_pct'], 1)}% frente à base"
            elif item["variacao_90_dias_pct"] is not None:
                variacao = f"{reais}; em 90 dias, {sinal(item['variacao_90_dias_pct'], 1)}%"
            else:
                variacao = reais
            leitura = " ".join((item["leitura"]["texto"], *item["leitura"]["limitacoes"]))
            linhas.append(
                f"| {ROTULO[item['id']]} (P2) "
                f"| ICE {numero(item['ice_us_centavos_lb'])} US¢/lb; "
                f"câmbio R$ {numero(item['cambio_reais_por_us'])} "
                f"| {variacao} | {leitura} {implicacao_preco(item)} |"
            )
    else:
        linhas += ["", "## P2. Açúcar em reais (ICE × câmbio)", "", "Dados de mercado indisponíveis."]
    return "\n".join(linhas) + "\n"


def main() -> None:
    DESTINO.write_text(gerar(), encoding="utf-8")


if __name__ == "__main__":
    main()
