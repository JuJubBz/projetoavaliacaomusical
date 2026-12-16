package br.edu.ifba.riffreview.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;

/**
 * O Hibernate cria a tabela codigos_verificacao com uma regra (CHECK) que só aceita as
 * finalidades que existiam na época: CADASTRO e RECUPERACAO_SENHA. Com ddl-auto=update ele
 * não refaz essa regra, então a nova finalidade TROCA_EMAIL seria recusada pelo banco.
 * Ao iniciar, apaga essa regra no Postgres (o Java já só grava valores do enum).
 * Rodar de novo não faz nada, porque a regra já não existe.
 */
@Component
public class LiberarFinalidadesCodigo implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(LiberarFinalidadesCodigo.class);

    private static final String REGRAS_DA_FINALIDADE = """
            SELECT conname FROM pg_constraint
            WHERE conrelid = to_regclass('codigos_verificacao')
              AND contype = 'c'
              AND pg_get_constraintdef(oid) ILIKE '%finalidade%'
            """;

    private final DataSource dataSource;

    public LiberarFinalidadesCodigo(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    @Override
    public void run(ApplicationArguments args) {
        try (Connection conexao = dataSource.getConnection()) {
            if (!"PostgreSQL".equalsIgnoreCase(conexao.getMetaData().getDatabaseProductName())) {
                return;
            }
            List<String> regras = new ArrayList<>();
            try (PreparedStatement consulta = conexao.prepareStatement(REGRAS_DA_FINALIDADE);
                 ResultSet linhas = consulta.executeQuery()) {
                while (linhas.next()) {
                    regras.add(linhas.getString(1));
                }
            }
            try (Statement comando = conexao.createStatement()) {
                for (String regra : regras) {
                    comando.execute("ALTER TABLE codigos_verificacao DROP CONSTRAINT \"" + regra.replace("\"", "\"\"") + "\"");
                    log.info("Regra antiga {} da tabela codigos_verificacao removida (libera a troca de e-mail).", regra);
                }
            }
        } catch (SQLException ex) {
            log.warn("Não deu para conferir as regras da tabela codigos_verificacao: {}", ex.getMessage());
        }
    }
}
