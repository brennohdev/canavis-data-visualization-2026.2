from canavis_api.aplicacao.consultar_metodologia import ConsultarMetodologia
from canavis_api.apresentacao.controladores.base import ControladorBase
from canavis_api.apresentacao.esquemas import ErroResposta, MetodologiaResposta


class MetodologiaControlador(ControladorBase):
    def __init__(self, consultar: ConsultarMetodologia) -> None:
        self._consultar = consultar
        super().__init__()

    def _registrar_rotas(self) -> None:
        self.router.add_api_route(
            "/metodologia",
            self.metodologia,
            methods=["GET"],
            response_model=MetodologiaResposta,
            responses={503: {"model": ErroResposta}},
        )

    def metodologia(self) -> MetodologiaResposta:
        return MetodologiaResposta.model_validate(self._consultar.executar(), from_attributes=True)
