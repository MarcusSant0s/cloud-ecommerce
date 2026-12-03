import ErrorState from "@/components/ErrorState";

export default function ProductNotFound() {
  return (
    <ErrorState
      description="Esta peça não existe ou não está mais no catálogo."
      eyebrow="Erro 404"
      homeHref="/pecas"
      homeLabel="Ver todas as peças"
      secondaryHref="/"
      secondaryLabel="Voltar para a home"
      title="Peça não encontrada"
    />
  );
}
