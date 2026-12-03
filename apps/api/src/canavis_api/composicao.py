from datetime import date

from fastapi import FastAPI

from canavis_api.adaptadores.calculo_canavis import CalculoCanavis
from canavis_api.adaptadores.catalogo_yaml import CatalogoYaml
from canavis_api.adaptadores.engine_insights import EngineRegras

from canavis_api.aplicacao.consultar_acucar import ConsultarAcucar
from canavis_api.aplicacao.consultar_cambio import ConsultarCambio
from canavis_api.aplicacao.consultar_cot import ConsultarCot
from canavis_api.aplicacao.consultar_fontes import ConsultarFontes
from canavis_api.aplicacao.consultar_insights import ConsultarInsights
from canavis_api.aplicacao.consultar_malha import ConsultarMalha
from canavis_api.aplicacao.consultar_metodologia import ConsultarMetodologia
from canavis_api.aplicacao.consultar_mix import ConsultarMix
from canavis_api.aplicacao.consultar_municipios import ConsultarMunicipios
from canavis_api.aplicacao.consultar_paises import ConsultarPaises
from canavis_api.aplicacao.consultar_panorama import ConsultarPanorama
from canavis_api.aplicacao.consultar_ranking import ConsultarRanking
from canavis_api.aplicacao.consultar_sensibilidade_mix import ConsultarSensibilidadeMix
from canavis_api.aplicacao.consultar_serie import ConsultarSerie
from canavis_api.aplicacao.consultar_tendencias import ConsultarTendencias
from canavis_api.aplicacao.consultar_territorios import ConsultarTerritorios
from canavis_api.aplicacao.producao_uf import ConsultarProducaoUF
from canavis_api.aplicacao.sugerir_afrouxamento import SugerirAfrouxamento
from canavis_api.aplicacao.simular_cenarios import SimularCenarios
from canavis_api.aplicacao.saude import ConsultarSaude, VerificarDados
from canavis_api.apresentacao.controladores.cenarios import CenariosControlador
from canavis_api.apresentacao.controladores.filtros import FiltrosControlador
from canavis_api.apresentacao.controladores.fontes import FontesControlador
from canavis_api.apresentacao.controladores.indicadores import IndicadoresControlador
from canavis_api.apresentacao.controladores.insights import InsightsControlador
from canavis_api.apresentacao.controladores.malhas import MalhasControlador
from canavis_api.apresentacao.controladores.mercado import MercadoControlador
from canavis_api.apresentacao.controladores.metodologia import MetodologiaControlador
from canavis_api.apresentacao.controladores.municipios import MunicipiosControlador
from canavis_api.apresentacao.controladores.producao_uf import ProducaoUFControlador
from canavis_api.apresentacao.controladores.saude import SaudeControlador
from canavis_api.apresentacao.controladores.territorios import TerritoriosControlador
from canavis_api.apresentacao.erros import registrar_erros
from canavis_api.apresentacao.spa import montar_spa
from canavis_api.repositorios.construcao_json import ConstrucaoJson
from canavis_api.repositorios.gold_duckdb import GoldDuckDB
from canavis_api.repositorios.indicadores_duckdb import IndicadoresDuckDB
from canavis_api.repositorios.malha_geojson import MalhaGeoJson
from canavis_api.repositorios.mercado_ao_vivo import MercadoAoVivo, criar_fontes_ao_vivo
from canavis_api.repositorios.mercado_duckdb import MercadoDuckDB
from canavis_api.repositorios.producao_duckdb import ProducaoDuckDB
from canavis_api.settings import Settings


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings.from_env()
    gold = GoldDuckDB(settings.data_dir, settings.query_timeout_s)
    repositorio = ProducaoDuckDB(settings.data_dir, gold)
    indicadores = IndicadoresDuckDB(gold)
    mercado = MercadoDuckDB(settings.external_dir)
    if settings.intl_live:
        mercado = MercadoAoVivo(mercado, criar_fontes_ao_vivo(settings.sources_file))
    calculo = CalculoCanavis()
    catalogo = CatalogoYaml(settings.catalog_file)
    fontes = ConsultarFontes(indicadores, calculo, mercado, date.today, catalogo)
    panorama = ConsultarPanorama(indicadores, calculo, catalogo)
    municipios = ConsultarMunicipios(indicadores, calculo)
    regras = EngineRegras(settings.regras_file)
    insights = ConsultarInsights(
        indicadores,
        calculo,
        panorama,
        municipios,
        fontes,
        mercado,
        regras,
        date.today,
    )
    controladores = [
        InsightsControlador(insights),
        CenariosControlador(SimularCenarios(indicadores, calculo, mercado, regras, date.today)),
        SaudeControlador(ConsultarSaude(VerificarDados(repositorio), fontes)),
        FontesControlador(fontes),
        TerritoriosControlador(ConsultarTerritorios(indicadores)),
        MalhasControlador(ConsultarMalha(MalhaGeoJson(settings.geo_dir))),
        MetodologiaControlador(
            ConsultarMetodologia(catalogo, fontes, ConstrucaoJson(settings.data_dir))
        ),
        IndicadoresControlador(
            panorama,
            ConsultarSerie(indicadores, calculo),
            ConsultarRanking(indicadores, calculo, regras.minimo_produtores),
            ConsultarMix(indicadores, calculo),
            ConsultarTendencias(indicadores, calculo),
            ConsultarSensibilidadeMix(indicadores, calculo, mercado),
        ),
        MunicipiosControlador(municipios),
        FiltrosControlador(SugerirAfrouxamento(municipios, indicadores, insights)),
        ProducaoUFControlador(ConsultarProducaoUF(repositorio)),
        MercadoControlador(
            ConsultarCambio(mercado),
            ConsultarAcucar(mercado),
            ConsultarPaises(mercado),
            ConsultarCot(mercado),
        ),
    ]
    app = FastAPI(title="CanaVis API", version="0.1.0")
    for controlador in controladores:
        app.include_router(controlador.router, prefix="/api/v1")
    registrar_erros(app)
    montar_spa(app, settings.static_dir)
    return app
