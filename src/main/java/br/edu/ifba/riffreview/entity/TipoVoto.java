package br.edu.ifba.riffreview.entity;

/**
 * Votos de uma avaliação (RF19 e RF20). Cada tipo pertence a um grupo,
 * e a pessoa tem no máximo um voto por grupo em cada avaliação.
 */
public enum TipoVoto {
    UTIL(GrupoVoto.UTILIDADE),
    NAO_UTIL(GrupoVoto.UTILIDADE),
    CONCORDO(GrupoVoto.CONCORDANCIA),
    DISCORDO(GrupoVoto.CONCORDANCIA);

    private final GrupoVoto grupo;

    TipoVoto(GrupoVoto grupo) {
        this.grupo = grupo;
    }

    public GrupoVoto getGrupo() {
        return grupo;
    }
}
