package br.edu.ifba.riffreview.config;

import br.edu.ifba.riffreview.entity.*;
import br.edu.ifba.riffreview.repository.*;
import br.edu.ifba.riffreview.service.DeezerIService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Popula o banco H2 em memória ao iniciar a aplicação com usuários, artistas,
 * obras e avaliações de exemplo para o RiffReview, enriquecendo capas e previews
 * de áudio de 30s através da API pública do Deezer.
 */

@Configuration
public class DadosIniciais {

    @Bean
    CommandLineRunner seed(
            UsuarioRepository usuarioRepo,
            ArtistaRepository artistaRepo,
            ObraRepository obraRepo,
            AvaliacaoRepository avaliacaoRepo,
            DeezerIService deezerService) {
        return args -> {
            if (usuarioRepo.count() > 0) {
                return;
            }

            // 1. Usuários iniciais (o primeiro pode ser usado facilmente para testes de login)
            Usuario u1 = usuarioRepo.save(new Usuario(null, "Duda Nascimento", "duda@riffreview.com",
                    "Apaixonada por MPB, indie rock e discos conceituais para ouvir de fone.",
                    "Chico Buarque, Tame Impala, Liniker", "Construção, Currents", "Cálice, Let It Happen"));
            Usuario u2 = usuarioRepo.save(new Usuario(null, "Paulo Everton", "paulo@ifba.edu.br",
                    "Curador de rock progressivo, jazz fusion e trilhas sonoras.",
                    "Pink Floyd, Milton Nascimento", "Clube da Esquina, Animals", "Tudo Que Você Podia Ser"));
            Usuario u3 = usuarioRepo.save(new Usuario(null, "Laíse Silva", "laise@exemplo.com",
                    "Do R&B ao pagode 90s — se tem groove, ganha 5 estrelas.",
                    "Djavan, Kendrick Lamar", "Luz, To Pimp a Butterfly", "Flor de Lis"));

            // 2. Artistas
            Artista a1 = artistaRepo.save(new Artista(null, "Chico Buarque", "MPB",
                    "Um dos maiores compositores da música brasileira, referência em letras poéticas e arranjos marcantes.",
                    "https://picsum.photos/seed/artista-chico/400/400"));
            Artista a2 = artistaRepo.save(new Artista(null, "Tame Impala", "Indie Rock",
                    "Projeto psicodélico liderado por Kevin Parker, misturando sintetizadores, baixo marcante e batidas hipnóticas.",
                    "https://picsum.photos/seed/artista-tame/400/400"));
            Artista a3 = artistaRepo.save(new Artista(null, "Liniker", "Soul / MPB",
                    "Voz potente da música brasileira contemporânea, transitando entre soul, R&B e MPB.",
                    "https://picsum.photos/seed/artista-liniker/400/400"));
            Artista a4 = artistaRepo.save(new Artista(null, "Milton Nascimento", "MPB",
                    "Ícone de Minas Gerais e voz inconfundível do Clube da Esquina.",
                    "https://picsum.photos/seed/artista-milton/400/400"));

            // 3. Obras (Álbuns e Músicas)
            Obra o1 = obraRepo.save(new Obra(null, "Construção", TipoObra.ALBUM, "MPB", 1971,
                    "https://picsum.photos/seed/capa-construcao/400/420", "", a1));
            Obra o2 = obraRepo.save(new Obra(null, "Cálice", TipoObra.MUSICA, "MPB", 1978,
                    "https://picsum.photos/seed/capa-calice/400/320", "", a1));
            Obra o3 = obraRepo.save(new Obra(null, "Currents", TipoObra.ALBUM, "Indie Rock", 2015,
                    "https://picsum.photos/seed/capa-currents/400/460", "", a2));
            Obra o4 = obraRepo.save(new Obra(null, "Let It Happen", TipoObra.MUSICA, "Indie Rock", 2015,
                    "https://picsum.photos/seed/capa-letithappen/400/340", "", a2));
            Obra o5 = obraRepo.save(new Obra(null, "CAJU", TipoObra.ALBUM, "Soul / MPB", 2024,
                    "https://picsum.photos/seed/capa-caju/400/440", "", a3));
            Obra o6 = obraRepo.save(new Obra(null, "Clube da Esquina", TipoObra.ALBUM, "MPB", 1972,
                    "https://picsum.photos/seed/capa-clube/400/380", "", a4));

            // Enriquecimento automático via API pública do Deezer (capas oficiais + trechos de 30s)
            List.of(o1, o2, o3, o4, o5, o6).forEach(deezerService::enriquecerObraExistente);

            // 4. Avaliações (Cards com textos de tamanhos variados para dar o efeito Pinterest)
            LocalDateTime agora = LocalDateTime.now();
            List<Avaliacao> seedAvaliacoes = List.of(
                    new Avaliacao(null, 5, "Obra-prima absoluta. Cada faixa parece um filme curto com arranjo de sopros impecável.", 42, agora.minusHours(1), u1, o1),
                    new Avaliacao(null, 5, "Let It Happen tem a melhor virada de sintetizador da década. Obrigatório ouvir com volume alto.", 38, agora.minusHours(2), u2, o4),
                    new Avaliacao(null, 4, "CAJU entrega tudo em produção e vocais. A faixa-título já nasce clássica.", 29, agora.minusHours(3), u3, o5),
                    new Avaliacao(null, 5, "Clube da Esquina é o álbum que eu levaria para uma ilha deserta. Harmonia pura.", 54, agora.minusHours(4), u2, o6),
                    new Avaliacao(null, 5, "Cálice arrepia do primeiro ao último segundo. Dueto histórico.", 31, agora.minusHours(5), u1, o2),
                    new Avaliacao(null, 4, "Currents envelheceu muito bem. O baixo em The Less I Know The Better continua viciante.", 25, agora.minusHours(6), u3, o3),
                    new Avaliacao(null, 5, "A métrica das proparoxítonas na faixa Construção é aula de composição.", 19, agora.minusHours(7), u2, o1),
                    new Avaliacao(null, 4, "Som envolvente, perfeito para dirigir à noite.", 14, agora.minusHours(8), u1, o3),
                    new Avaliacao(null, 5, "Liniker no auge da maturidade artística. Letras íntimas e banda afiadíssima.", 33, agora.minusHours(9), u1, o5),
                    new Avaliacao(null, 5, "Tudo Que Você Podia Ser abre o disco com uma energia absurda.", 21, agora.minusHours(10), u3, o6),
                    new Avaliacao(null, 4, "A transição no meio de Let It Happen parece um disco riscado que vira êxtase.", 17, agora.minusHours(11), u1, o4),
                    new Avaliacao(null, 5, "Produção impecável para 1971, cada instrumento tem seu espaço.", 22, agora.minusHours(12), u3, o1),
                    new Avaliacao(null, 3, "Bom disco, mas algumas faixas do meio perdem um pouco o ritmo.", 8, agora.minusHours(13), u2, o5),
                    new Avaliacao(null, 5, "Obra essencial para entender a música brasileira.", 16, agora.minusHours(14), u1, o6),
                    new Avaliacao(null, 4, "Versão ao vivo dessa música consegue ser ainda mais emocionante.", 11, agora.minusHours(15), u3, o2),
                    new Avaliacao(null, 5, "Synth-pop psicodélico no ponto exato.", 27, agora.minusHours(16), u2, o3),
                    new Avaliacao(null, 4, "Arranjos de cordas de Rogério Duprat fazem toda a diferença.", 15, agora.minusHours(17), u1, o1),
                    new Avaliacao(null, 5, "Um dos melhores álbuns nacionais dos últimos anos.", 24, agora.minusHours(18), u3, o5),
                    new Avaliacao(null, 4, "Clássico atemporal que atravessa gerações sem perder força.", 12, agora.minusHours(19), u2, o2),
                    new Avaliacao(null, 5, "Ouvia no repeat durante toda a faculdade. Memória afetiva pura.", 18, agora.minusHours(20), u1, o4),
                    new Avaliacao(null, 5, "Cada nova audição revela um detalhe diferente no violão e nas vozes.", 20, agora.minusHours(21), u3, o6),
                    new Avaliacao(null, 4, "Capa icônica e sonoridade que influenciou metade do indie atual.", 13, agora.minusHours(22), u2, o3)
            );
            avaliacaoRepo.saveAll(seedAvaliacoes);
        };
    }
}
