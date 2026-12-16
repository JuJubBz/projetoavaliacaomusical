package br.edu.ifba.riffreview.config;

import br.edu.ifba.riffreview.security.JwtAuthFilter;
import br.edu.ifba.riffreview.security.JwtService;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;

/**
 * Segurança da API: BCrypt para as senhas (RNF07) e JWT nas rotas que gravam dados (RNF10).
 *
 * Regras:
 * - Qualquer GET é público (o visitante pode ler avaliações, perfis, obras e pesquisar),
 *   exceto GET /api/usuarios/me, que devolve e-mail e nome do cadastro do usuário logado.
 * - Cadastro (POST /api/usuarios) e login (POST /api/usuarios/login) são públicos.
 * - Códigos por e-mail (POST /api/auth/**: confirmar cadastro e recuperar senha) são públicos.
 * - Todo o resto (POST, PUT, DELETE) exige "Authorization: Bearer <token>".
 * - Sem sessão no servidor: cada requisição se identifica pelo token.
 */
@Configuration
public class SecurityConfig {

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http, JwtService jwtService) throws Exception {
        http
                // API REST sem cookies de sessão: CSRF não se aplica
                .csrf(csrf -> csrf.disable())
                // Usa o CorsConfigurationSource definido em CorsConfig
                .cors(Customizer.withDefaults())
                .sessionManagement(sessao -> sessao.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .formLogin(form -> form.disable())
                .httpBasic(basic -> basic.disable())
                .authorizeHttpRequests(rotas -> rotas
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        // Dados completos do próprio usuário: precisa de token, mesmo sendo GET
                        .requestMatchers(HttpMethod.GET, "/api/usuarios/me", "/api/usuarios/me/**").authenticated()
                        .requestMatchers(HttpMethod.GET, "/**").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/usuarios", "/api/usuarios/login").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/auth/**").permitAll()
                        .requestMatchers("/error").permitAll()
                        .anyRequest().authenticated())
                .exceptionHandling(erros -> erros
                        // Sem token, ou com token inválido/expirado, numa rota protegida: 401 no formato ApiError
                        .authenticationEntryPoint((request, response, ex) -> {
                            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                            response.setCharacterEncoding(StandardCharsets.UTF_8.name());
                            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                            String caminho = request.getRequestURI().replace("\"", "");
                            response.getWriter().write(
                                    "{\"timestamp\":\"" + LocalDateTime.now() + "\",\"status\":401,"
                                            + "\"error\":\"Unauthorized\",\"message\":\"Faça login para continuar.\","
                                            + "\"path\":\"" + caminho + "\",\"errors\":[]}");
                        }))
                .addFilterBefore(new JwtAuthFilter(jwtService), UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}
