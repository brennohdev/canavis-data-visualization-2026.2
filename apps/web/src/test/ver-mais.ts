import { fireEvent, screen } from "@testing-library/react";

export async function abrirVerMais(nome: RegExp) {
  const resumo = (await screen.findByText(nome)).closest("summary");
  if (resumo === null) throw new Error("seção Ver mais sem summary");
  const detalhes = resumo.parentElement as HTMLDetailsElement;
  detalhes.open = true;
  fireEvent(detalhes, new Event("toggle"));
  return detalhes;
}
