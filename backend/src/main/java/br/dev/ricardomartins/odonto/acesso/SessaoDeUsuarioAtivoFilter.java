package br.dev.ricardomartins.odonto.acesso;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * A sessão guarda uma cópia do usuário feita no login. Este filtro confere, a cada requisição, se ele
 * continua ativo e com o mesmo papel; se não, encerra a sessão e a requisição segue como anônima (401).
 *
 * <p>Não é um bean de propósito: o Spring Boot o registraria também fora da cadeia de segurança.
 */
final class SessaoDeUsuarioAtivoFilter extends OncePerRequestFilter {

    private final UsuarioRepository usuarios;

    SessaoDeUsuarioAtivoFilter(UsuarioRepository usuarios) {
        this.usuarios = usuarios;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        Authentication autenticacao = SecurityContextHolder.getContext().getAuthentication();
        if (autenticacao != null && autenticacao.getPrincipal() instanceof UsuarioAutenticado usuario
                && !usuarios.existsByIdAndPapelAndAtivoTrue(usuario.usuarioId(), usuario.papel())) {
            HttpSession sessao = request.getSession(false);
            if (sessao != null) {
                sessao.invalidate();
            }
            SecurityContextHolder.clearContext();
        }
        chain.doFilter(request, response);
    }
}
