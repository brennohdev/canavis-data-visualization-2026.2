from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from canavis_api.dominio.erros import (
    ConsultaDemorada,
    DadosIndisponiveis,
    MercadoIndisponivel,
    ParametroInvalido,
    ParametroMercadoInvalido,
    ProducaoNaoEncontrada,
    TerritorioNaoEncontrado,
)


def _nao_encontrada(_: Request, erro: Exception) -> JSONResponse:
    assert isinstance(erro, ProducaoNaoEncontrada)
    detalhe = f"Sem dados para a UF «{erro.sigla}» no ano {erro.ano}."
    return JSONResponse({"detail": detalhe}, status_code=404)


def _indisponiveis(_: Request, __: Exception) -> JSONResponse:
    detalhe = "Dados indisponíveis no momento. Tente novamente mais tarde."
    return JSONResponse({"detail": detalhe}, status_code=503)


def _mercado_indisponivel(_: Request, __: Exception) -> JSONResponse:
    detalhe = "Dados de mercado indisponíveis no momento. Tente novamente mais tarde."
    return JSONResponse({"detail": detalhe}, status_code=503)


def _parametro_invalido(_: Request, erro: Exception) -> JSONResponse:
    assert isinstance(erro, ParametroMercadoInvalido)
    detalhe = f"Valor inválido para «{erro.parametro}»: «{erro.valor}»."
    return JSONResponse({"detail": detalhe}, status_code=422)


def _parametro_invalido_indicadores(_: Request, erro: Exception) -> JSONResponse:
    assert isinstance(erro, ParametroInvalido)
    detalhe = f"Valor inválido para «{erro.parametro}»: {erro.motivo}."
    return JSONResponse({"detail": detalhe}, status_code=422)


def _territorio_nao_encontrado(_: Request, erro: Exception) -> JSONResponse:
    assert isinstance(erro, TerritorioNaoEncontrado)
    detalhe = f"Território «{erro.territorio_id}» não encontrado."
    return JSONResponse({"detail": detalhe}, status_code=404)


def _consulta_demorada(_: Request, __: Exception) -> JSONResponse:
    detalhe = "A consulta demorou mais que o permitido. Tente novamente."
    return JSONResponse({"detail": detalhe}, status_code=503)


def _validacao(_: Request, erro: Exception) -> JSONResponse:
    assert isinstance(erro, RequestValidationError)
    primeiro = erro.errors()[0] if erro.errors() else {}
    caminho = primeiro.get("loc", ())
    parametro = str(caminho[-1]) if len(caminho) > 1 else "requisição"
    mensagem = str(primeiro.get("msg", "valor não aceito")).rstrip(".")
    detalhe = f"Valor inválido para «{parametro}»: {mensagem}."
    return JSONResponse({"detail": detalhe}, status_code=422)


def registrar_erros(app: FastAPI) -> None:
    app.add_exception_handler(ProducaoNaoEncontrada, _nao_encontrada)
    app.add_exception_handler(DadosIndisponiveis, _indisponiveis)
    app.add_exception_handler(MercadoIndisponivel, _mercado_indisponivel)
    app.add_exception_handler(ParametroMercadoInvalido, _parametro_invalido)
    app.add_exception_handler(ParametroInvalido, _parametro_invalido_indicadores)
    app.add_exception_handler(TerritorioNaoEncontrado, _territorio_nao_encontrado)
    app.add_exception_handler(ConsultaDemorada, _consulta_demorada)
    app.add_exception_handler(RequestValidationError, _validacao)
