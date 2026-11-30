from canavis_api.aplicacao.consultar_fontes import ConsultarFontes
from canavis_api.apresentacao.controladores.base import ControladorBase
from canavis_api.apresentacao.esquemas import ErroResposta, FonteDadosResposta, FontesResposta


class FontesControlador(ControladorBase):
    def __init__(self, consultar: ConsultarFontes) -> None:
        self._consultar = consultar
        super().__init__()

    def _registrar_rotas(self) -> None:
        self.router.add_api_route(
            "/fontes",
            self.fontes,
            methods=["GET"],
            response_model=FontesResposta,
            responses={503: {"model": ErroResposta}},
        )

    def fontes(self) -> FontesResposta:
        fontes = self._consultar.executar()
        return FontesResposta(
            fontes=[FonteDadosResposta.model_validate(f, from_attributes=True) for f in fontes]
        )
