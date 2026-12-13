package br.edu.ifba.riffreview.dto;

import br.edu.ifba.riffreview.entity.TipoObra;

import java.time.LocalDateTime;

/**
 * DTO de saída de uma Avaliação (um Card na grade Pinterest e no Card aberto).
 * Traz os dados desnormalizados de autor e obra para o front-end renderizar em uma única chamada.
 */
public record AvaliacaoResponseDTO(
        Long id,
        Integer nota,
        String texto,
        Integer curtidas,
        LocalDateTime criadoEm,
        Long autorId,
        String autorNome,
        Long obraId,
        String obraTitulo,
        TipoObra obraTipo,
        String obraGenero,
        String obraCapaUrl,
        String obraTrechoAudioUrl,
        Long artistaId,
        String artistaNome,
        // Placar de votos (RF19 e RF20) e total de comentários com respostas (RF21 e RF22)
        long util,
        long naoUtil,
        long concordo,
        long discordo,
        long comentarios,
        // Imagem própria do card; nula = usar obraCapaUrl
        String imagemUrl,
        // Para o card mostrar a foto e o @ de quem escreveu
        String autorUsername,
        String autorFotoUrl) {
}
