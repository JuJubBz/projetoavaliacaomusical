# PRG04API — DTO, conversão e tratamento de exceções

Base: `http://localhost:8080/usuarios`

## Estrutura (src/main/java/br/edu/ifba/prg04api)
- `entity/Usuario` — entidade JPA (nunca sai da API)
- `dto/UsuarioRequestDTO` — entrada do POST (nome, e-mail; sem id)
- `dto/UsuarioUpdateRequestDTO` — entrada do PUT (id, nome, e-mail)
- `dto/UsuarioResponseDTO` — saída de todos os endpoints (id, nome, e-mail)
- `mapper/UsuarioMapper` — conversão Entity <-> DTO
- `exception/` — `RecursoNaoEncontradoException` (404), `ConflitoException` (409),
  `ApiError` (formato padrão de erro) e `GlobalExceptionHandler` (@RestControllerAdvice)
- `service`, `repository`, `controller`, `config` — camadas

## Padrão de erro (todas as falhas)
```json
{ "timestamp": "...", "status": 404, "error": "Not Found",
  "message": "Usuário não encontrado: 999", "path": "/usuarios/findbyid/999", "errors": [] }
```

## Validar
1. Reinicie a API (H2 em memória).
2. Postman: Import da coleção (Desktop Agent) > Run collection. 16 requests com testes automáticos.
