from dataclasses import dataclass
from canavis.domain.regras import Insight, Limiares, numero


@dataclass(frozen=True)
class ContextoMeta:
    territorio: str
    ano: int
    produtividade: float
    meta: float
    rotulo: str
    anos_atingidos: int
    anos_total: int
    inicio: int
    fim: int
    maximo: float
    ano_maximo: int
    dominante: tuple[str, float] | None = None


@dataclass(frozen=True)
class ContextoPreco:
    rotulo: str
    ice: float
    cambio: float
    reais_por_t: float
    base_reais_por_t: float | None
    data: str
    variacao_90_dias: float | None = None


def reais(valor: float) -> str:
    return f"R$ {valor:,.0f}".replace(",", ".")


def ler_meta(c: ContextoMeta, l: Limiares) -> Insight:
    folga = c.produtividade - c.meta
    abertura = f"Com a meta de {numero(c.meta)} t/ha ({c.rotulo}), "
    if abs(folga) < l.empate_t_ha:
        texto = (
            f"{abertura}{c.territorio} em {c.ano} ficou em linha: {numero(c.produtividade)} t/ha."
        )
    elif folga < 0:
        texto = (
            f"{abertura}faltaram {numero(-folga)} t/ha ({numero(-100 * folga / c.meta)}% da meta) "
            f"para {c.territorio} em {c.ano} ({numero(c.produtividade)} t/ha)."
        )
    else:
        texto = (
            f"{abertura}{c.territorio} em {c.ano} ficou {numero(folga)} t/ha acima "
            f"({numero(c.produtividade)} t/ha)."
        )
    notas = []
    if c.anos_total:
        notas.append(
            f"A meta foi atingida em {c.anos_atingidos} de {c.anos_total} anos "
            f"entre {c.inicio} e {c.fim}."
        )
    if c.meta > c.maximo:
        notas.append(
            f"Nenhum ano de {c.inicio} a {c.fim} chegou a essa meta; "
            f"o máximo foi {numero(c.maximo)} t/ha em {c.ano_maximo}."
        )
    elif abs(c.meta - c.maximo) < 1e-9:
        notas.append(
            f"A meta é o pico da própria série, de {c.ano_maximo}: um ano isolado, não um patamar."
        )
    elif folga >= l.empate_t_ha:
        notas.append("Uma meta abaixo do realizado funciona como piso de manutenção.")
    if c.dominante is not None and c.dominante[1] >= l.dominancia_pct:
        nome, parte = c.dominante
        notas.append(
            f"A média das UFs é dominada por {nome}, com {numero(parte)}% da produção; "
            "compare com cautela."
        )
    return Insight(
        "R17",
        "destacar",
        texto,
        "atencao" if folga <= -l.empate_t_ha else "info",
        {
            "meta_t_ha": c.meta,
            "distancia_t_ha": folga,
            "anos_atingidos": c.anos_atingidos,
            "anos_total": c.anos_total,
        },
        tuple(notas),
    )


def ler_preco(c: ContextoPreco, l: Limiares) -> Insight:
    equivalencia = (
        f"o açúcar a {numero(c.ice)} US¢/lb na bolsa de Nova York (ICE) e o dólar a "
        f"R$ {numero(c.cambio)} equivalem a {reais(c.reais_por_t)}/t"
    )
    variacao = None
    if c.base_reais_por_t is None:
        texto = f"Em {c.data}, {equivalencia}."
        if c.variacao_90_dias is not None and abs(c.variacao_90_dias) >= 0.05:
            sentido = "subiu" if c.variacao_90_dias > 0 else "caiu"
            texto += (
                f" Em cerca de 90 dias, essa conversão {sentido} "
                f"{numero(abs(c.variacao_90_dias))}%."
            )
    else:
        variacao = 100 * (c.reais_por_t / c.base_reais_por_t - 1)
        if abs(variacao) < 0.05:
            comparacao = f"igual à base ({reais(c.base_reais_por_t)}/t)"
        else:
            lado = "acima" if variacao > 0 else "abaixo"
            comparacao = f"{numero(abs(variacao))}% {lado} da base ({reais(c.base_reais_por_t)}/t)"
        texto = f"Na hipótese ({c.rotulo}), {equivalencia}, {comparacao}."
    texto += " É uma conversão aritmética, não é previsão."
    notas = ["Considera só ICE e câmbio; não inclui prêmio, frete, impostos nem custo."]
    forte = variacao is not None and round(abs(variacao), 2) >= l.variacao_mercado
    if forte:
        notas.append("Serve de pergunta para o comercial, não de recomendação de mix.")
    evidencias = {
        "ice_us_cents_lb": c.ice,
        "cambio_r_por_us": c.cambio,
        "reais_por_t": c.reais_por_t,
    }
    if variacao is not None:
        evidencias["variacao_base_pct"] = variacao
    return Insight(
        "R18", "destacar", texto, "atencao" if forte else "info", evidencias, tuple(notas)
    )
