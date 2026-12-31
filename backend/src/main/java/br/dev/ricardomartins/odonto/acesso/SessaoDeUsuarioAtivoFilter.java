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
 * <p>Também recusa a página aberta por outra pessoa: as abas do navegador dividem o cookie, e sem isso uma
 * evolução escrita numa aba seria gravada em nome de quem entrou depois em outra. O cliente informa o dono
 * da página em {@value #USUARIO_DA_PAGINA}; a sessão de quem entrou por último não é afetada.
 *
 * <p>Não é um bean de propósito: o Spring Boot o registraria também fora da cadeia de segurança.
 */
final class SessaoDeUsuarioAtivoFilter extends OncePerRequestFilter {

    static final String USUARIO_DA_PAGINA = "X-Usuario-Id";

    private final UsuarioRepository usuarios;

    SessaoDeUsuarioAtivoFilter(UsuarioRepository usuarios) {
        this.usuarios = usuarios;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        Authentication autenticacao = SecurityContextHolder.getContext().getAuthentication();
        if (autenticacao != null && autenticacao.getPrincipal() instanceof UsuarioAutenticado usuario) {
            if (!usuarios.existsByIdAndPapelAndAtivoTrue(usuario.usuarioId(), usuario.papel())) {
                HttpSession sessao = request.getSession(false);
                if (sessao != null) {
                    sessao.invalidate();
                }
                SecurityContextHolder.clearContext();
            } else if (paginaDeOutraConta(request, usuario)) {
                SecurityContextHolder.clearContext();
            }
        }
        chain.doFilter(request, response);
    }

    private static boolean paginaDeOutraConta(HttpServletRequest request, UsuarioAutenticado usuario) {
        String daPagina = request.getHeader(USUARIO_DA_PAGINA);
        return daPagina != null && !daPagina.equals(usuario.usuarioId().toString());
    }
}
