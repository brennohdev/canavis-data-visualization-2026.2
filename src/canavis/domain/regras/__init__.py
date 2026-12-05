from dataclasses import dataclass, field, fields
from math import isfinite
from statistics import median, stdev

Valor = str | int | float


@dataclass(frozen=True)
class Tendencia:
    classe: str
    inclinacao: float | None
    inferior: float | None
    superior: float | None
    classe_sem_ultimo: str | None = None
    robusta_concorda: bool | None = None

    @property
    def direcao(self) -> str | None:
        if self.inferior is None or self.superior is None or self.inclinacao is None:
            return None
        if self.inferior > 0 and self.classe == "sobe":
            return "sobe"
        if self.superior < 0 and self.classe == "cai":
            return "cai"
        return None


@dataclass(frozen=True)
class Contexto:
    territorio: str
    ano: int
    produtividade: float | None = None
    area: float | None = None
    referencia: str = "média ponderada da seleção"
    pares: int | None = None
    desvio: float | None = None
    fontes: tuple[tuple[str, int, str], ...] = ()
    municipios: tuple[int, int, int, int] | None = None
    serie: tuple[tuple[int, float | None], ...] = ()
    tendencias: dict[int, Tendencia] = field(default_factory=dict)
    meta: float | None = None
    micros: tuple[tuple[str, float], ...] = ()
    industrial: bool = False
    safra: str | None = None
    share: float | None = None
    shares_ufs: tuple[float, ...] = ()
    previsao: bool = False
    mercado: tuple[float, float, float, str, int] | None = None
    fontes_fora: tuple[str, ...] = ()
    paises: tuple[tuple[str, str, str, float, float], ...] = ()
    quebra_ano: int | None = None
    quebra_confirmada: bool = False


@dataclass(frozen=True)
class Limiares:
    pares_min: int
    produtores_min: int
    cobertura_min: float
    desvio_alinhado: float
    desvio_destaque: float
    empate_t_ha: float
    variacao_anual: float
    desvios_historicos: float
    pontos_tendencia_min: int
    microrregioes_min: int
    razao_micros: float
    defasagem_anos: int
    variacao_mercado: float
    atraso_dias_uteis: int
    variacao_paises: float
    area_min_ha: float
    dominancia_pct: float

    def __post_init__(self) -> None:
        for campo in fields(self):
            valor = getattr(self, campo.name)
            if type(valor) not in (int, float) or not isfinite(valor) or valor < 0:
                raise ValueError(f"Limiar inválido: {campo.name}.")
            if campo.type is int and (type(valor) is not int or valor < 1):
                raise ValueError(f"Limiar de contagem inválido: {campo.name}.")
        if not 0 < self.cobertura_min <= 1:
            raise ValueError("Cobertura deve ser uma fração maior que zero e até um.")
        if self.desvio_alinhado > self.desvio_destaque or self.razao_micros <= 1:
            raise ValueError("Limiares de comparação inconsistentes.")


@dataclass(frozen=True)
class Insight:
    regra_id: str
    funcao: str
    texto: str
    severidade: str
    evidencias: dict[str, Valor]
    limitacoes: tuple[str, ...] = ()


def numero(valor: float) -> str:
    return f"{valor:.2f}".replace(".", ",")


def data_br(iso: str) -> str:
    ano, mes, dia = iso[:10].split("-")
    return f"{dia}/{mes}/{ano}"
def variacao(atual: float, anterior: float | None) -> float | None:
    return None if anterior is None or anterior <= 0 else 100 * (atual - anterior) / anterior


def descrever(c: Contexto, l: Limiares) -> list[Insight]:
    ano = c.ano
    if c.produtividade is None:
        texto = "Não há produtividade registrada para este recorte. Tente escolher outro ano ou ampliar a janela."
    else:
        texto = (
            f"{c.territorio}, {ano}: produtividade de "
            f"{numero(c.produtividade)} t/ha (IBGE, Produção Agrícola Municipal)."
        )
    itens = [Insight("R01", "descrever", texto, "info", {"ano": ano, "territorio": c.territorio})]
    if c.pares is not None:
        nota = ("Grupo com poucas UFs; leitura frágil.",) if c.pares < l.pares_min else ()
        texto = f"Em {ano}, a referência é a {c.referencia}, com {c.pares} UFs com dados."
        itens.append(
            Insight("R02", "descrever", texto, "info", {"pares": c.pares, "ano": ano}, nota)
        )
    anos = [a for _, a, _ in c.fontes]
    diferenca = max(anos) - min(anos) if anos else 0
    if diferenca or c.fontes_fora:
        partes = []
        if diferenca:
            partes.append(
                "Último período por fonte: " + "; ".join(f"{n}: {r}" for n, _, r in c.fontes) + "."
            )
        if c.fontes_fora:
            partes.append("Dados indisponíveis: " + ", ".join(c.fontes_fora) + ".")
        nivel = "atencao" if c.fontes_fora or diferenca >= l.defasagem_anos else "info"
        itens.append(
            Insight("R03", "descrever", " ".join(partes), nivel, {"defasagem_anos": diferenca})
        )
    if c.municipios is not None:
        n, z, s, a = c.municipios
        texto = (
            f"{n} de {n + z + s + a} municípios produzem cana em {ano}; "
            f"{z} têm produção zero registrada e {s} estão sem informação "
            "(dado não divulgado pelo IBGE)."
        )
        if a:
            texto += f" Outros {a} não têm registro."
        itens.append(
            Insight(
                "R04",
                "descrever",
                texto,
                "info",
                {
                    "ano": ano,
                    "presente": n,
                    "sem_producao": z,
                    "suprimido": s,
                    "sem_registro": a,
                },
            )
        )
    return itens


def _destaque(regra: str, texto: str, evidencias: dict[str, Valor], *notas: str) -> Insight:
    return Insight(regra, "destacar", texto, "atencao", evidencias, notas)


def comparacoes(c: Contexto, l: Limiares) -> list[Insight]:
    itens = []
    if c.desvio is not None:
        d = abs(c.desvio)
        lado = "acima" if c.desvio > 0 else "abaixo"
        if d < l.desvio_alinhado:
            leitura = "em linha com a"
        elif d < l.desvio_destaque:
            leitura = f"{numero(d)}% ligeiramente {lado} da"
        else:
            leitura = f"{numero(d)}% {lado} da"
        texto = f"Em {c.ano}, a produtividade ficou {leitura} {c.referencia}."
        forte = d >= l.desvio_destaque and (c.pares is None or c.pares >= l.pares_min)
        itens.append(
            Insight(
                "R05",
                "destacar" if forte else "descrever",
                texto,
                "atencao" if forte else "info",
                {"ano": c.ano, "desvio_pct": c.desvio},
            )
        )
    serie = dict(c.serie)
    valores = [v for v in serie.values() if v is not None]
    if c.produtividade is not None:
        delta = variacao(c.produtividade, serie.get(c.ano - 1))
        if delta is not None and abs(delta) >= l.variacao_anual:
            direcao = "alta" if delta > 0 else "queda"
            historico = [v for a, v in c.serie if a < c.ano and v is not None]
            notas = ()
            if len(historico) > 1 and abs(c.produtividade - sum(historico) / len(historico)) > (
                l.desvios_historicos * stdev(historico)
            ):
                notas = ("Valor fora do padrão histórico.",)
            itens.append(
                _destaque(
                    "R06",
                    f"Em {c.ano}, houve {direcao} de {numero(abs(delta))}% frente a {c.ano - 1}.",
                    {"variacao_pct": delta},
                    *notas,
                )
            )
        if c.meta is not None and c.produtividade < c.meta:
            diferenca = c.meta - c.produtividade
            notas = ()
            if valores and c.meta > max(valores):
                inicio = min(a for a, v in c.serie if v is not None)
                notas = (f"Meta acima de qualquer valor observado desde {inicio}.",)
            itens.append(
                _destaque(
                    "R08",
                    f"Em {c.ano}, faltaram {numero(diferenca)} t/ha "
                    f"({numero(100 * diferenca / c.meta)}%) para a meta de "
                    f"{numero(c.meta)} t/ha.",
                    {"meta_t_ha": c.meta},
                    *notas,
                )
            )
    t5, t10 = c.tendencias.get(5), c.tendencias.get(10)
    if (
        len(valores) >= l.pontos_tendencia_min
        and t5
        and t10
        and t5.direcao
        and t10.direcao
        and t5.direcao != t10.direcao
    ):
        notas = []
        if any(t.classe_sem_ultimo and t.classe_sem_ultimo != t.classe for t in (t5, t10)):
            notas.append(f"A leitura muda sem o dado de {c.ano}.")
        divergentes = [
            f"{janela} anos"
            for janela, t in ((5, t5), (10, t10))
            if t.robusta_concorda is False
        ]
        if divergentes:
            notas.append(
                f"Dando menos peso a anos atípicos, o sentido não se confirma nos últimos "
                f"{' e '.join(divergentes)}."
            )
        if not c.quebra_confirmada:
            notas.append("Os testes não confirmam uma mudança de patamar na série.")
        texto = (
            f"Até {c.ano}, o ritmo de variação depende da janela: {numero(t5.inclinacao)} t/ha por ano "
            f"nos últimos 5 anos (margem de incerteza: de {numero(t5.inferior)} a "
            f"{numero(t5.superior)}) e {numero(t10.inclinacao)} t/ha por ano nos últimos 10 anos "
            f"(margem de incerteza: de {numero(t10.inferior)} a {numero(t10.superior)})."
        )
        itens.append(_destaque("R07", texto, {"ano": c.ano}, *notas))
    if len(c.micros) >= l.microrregioes_min:
        pior = min(v for _, v in c.micros)
        melhor = max(v for _, v in c.micros)
        if pior > 0 and melhor / pior >= l.razao_micros:
            topo = sorted(n for n, v in c.micros if melhor - v < l.empate_t_ha)
            base = sorted(n for n, v in c.micros if v == pior)
            notas = (f"Empate técnico entre {' e '.join(topo)}.",) if len(topo) > 1 else ()
            texto = (
                f"Em {c.ano}, a produtividade das microrregiões da Paraíba variou de "
                f"{numero(pior)} t/ha ({', '.join(base)}) a {numero(melhor)} t/ha "
                f"({', '.join(topo)})."
            )
            itens.append(_destaque("R09", texto, {"minimo": pior, "maximo": melhor}, *notas))
    return itens


def avaliar(c: Contexto, l: Limiares) -> tuple[Insight, ...]:
    itens = descrever(c, l) + comparacoes(c, l)
    mediana = median(c.shares_ufs) if c.shares_ufs else None
    if c.industrial:
        if c.share is None or mediana is None:
            itens.append(
                Insight(
                    "R10",
                    "descrever",
                    f"Sem dado industrial comparável para {c.territorio} no recorte de {c.ano}.",
                    "info",
                    {"ano": c.ano},
                )
            )
        else:
            situacao = " (estimativa da Conab)" if c.previsao else ""
            texto = (
                f"Na safra {c.safra}{situacao}, o açúcar representa {numero(c.share)}% "
                f"do ATR de {c.territorio}; mediana das UFs: {numero(mediana)}%."
            )
            itens.append(
                _destaque(
                    "R10",
                    texto,
                    {"share_atr_pct": c.share, "mediana_pct": mediana},
                    "Os fatores do CONSECANA usados na conversão para ATR são premissas ainda não confirmadas.",
                )
            )
    alta = False
    if c.mercado is not None:
        delta, ice, ptax, data, atraso = c.mercado
        if abs(delta) >= l.variacao_mercado:
            alta = (
                delta > 0
                and atraso <= l.atraso_dias_uteis
                and data[:4] in (str(c.ano), str(c.ano + 1))
            )
            direcao = "subiu" if delta > 0 else "caiu"
            notas = (f"Último dado de {data_br(data)}.",) if atraso > l.atraso_dias_uteis else ()
            texto = (
                f"Até {data_br(data)}, o açúcar em reais {direcao} {numero(abs(delta))}% em "
                f"cerca de 90 dias (ICE a {numero(ice)} US¢/lb e dólar PTAX a R$ {numero(ptax)})."
            )
            itens.append(_destaque("R11", texto, {"variacao_pct": delta}, *notas))
    motivos = []
    if c.pares is not None and c.pares < l.pares_min:
        motivos.append("poucas UFs com dados no grupo")
    if c.municipios is not None:
        n, z, _, _ = c.municipios
        if n < l.produtores_min:
            motivos.append("poucos municípios produtores para o ranking")
        if n + z < l.cobertura_min * sum(c.municipios):
            motivos.append("cobertura municipal insuficiente")
    if c.serie:
        anos = [a for a, _ in c.serie]
        if sum(v is not None for _, v in c.serie) < l.cobertura_min * (c.ano - min(anos) + 1):
            motivos.append("cobertura histórica insuficiente")
    if c.produtividade is None:
        motivos.append("produtividade ausente")
    if motivos:
        itens.append(
            Insight(
                "R12",
                "sugerir",
                "Dados insuficientes para recomendar nesta combinação: " + "; ".join(motivos) + ".",
                "recusa",
                {"ano": c.ano},
            )
        )
    else:
        t10 = c.tendencias.get(10)
        if c.desvio is not None and c.desvio <= -l.desvio_destaque and t10 and t10.direcao == "cai":
            if c.area is None or c.area < l.area_min_ha:
                texto = "Olhar com cautela: base pequena ou área colhida ausente."
                nivel = "recusa"
            else:
                texto = (
                    f"Vale revisar a priorização de área e tratos em {c.territorio}; "
                    f"confira a área colhida em {c.ano} ({numero(c.area)} ha) antes de decidir."
                )
                nivel = "atencao"
            itens.append(Insight("R13", "sugerir", texto, nivel, {"ano": c.ano}))
        if (
            alta
            and not c.previsao
            and c.share is not None
            and mediana is not None
            and c.share < mediana
        ):
            itens.append(
                Insight(
                    "R14",
                    "sugerir",
                    "Com a alta observada e a participação abaixo "
                    "da mediana, vale levar à reunião com o comercial uma pergunta "
                    f"sobre o mix da safra {c.safra}.",
                    "info",
                    {"safra": c.safra or ""},
                )
            )
    for pais, indicador, safra, atual, anterior in c.paises:
        delta = variacao(atual, anterior)
        if delta is not None and abs(delta) >= l.variacao_paises:
            lado = "maiores" if delta > 0 else "menores"
            texto = (
                f"Na safra {safra}, o Departamento de Agricultura dos EUA (USDA) estima "
                f"{indicador} {numero(abs(delta))}% {lado} que na safra anterior (país: {pais})."
            )
            itens.append(_destaque("R15", texto, {"pais": pais, "variacao_pct": delta}))
    if c.quebra_ano is not None and not c.quebra_confirmada:
        nota = "É uma divisão exploratória: os testes estatísticos não confirmam uma quebra."
        texto = (
            f"A série de produtividade até {c.ano} aparece dividida em dois patamares a partir de "
            f"{c.quebra_ano}."
        )
        itens.append(_destaque("R16", texto, {"ano_candidato": c.quebra_ano}, nota))
    return tuple(sorted(itens, key=lambda i: i.regra_id))


def priorizar(itens: tuple[Insight, ...], n: int) -> tuple[Insight, ...]:
    elegiveis = [i for i in itens if i.severidade != "recusa" and i.funcao != "descrever"]
    ordem = {"sugerir": 0, "destacar": 1}
    return tuple(sorted(elegiveis, key=lambda i: (ordem[i.funcao], i.regra_id))[:n])
