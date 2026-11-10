package it.sdf.calisteo2.security;

import it.sdf.calisteo2.entity.Utente;
import it.sdf.calisteo2.repository.UtenteRepository;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class UtenteUserDetailsService implements UserDetailsService {

    private final UtenteRepository utenteRepository;

    public UtenteUserDetailsService(UtenteRepository utenteRepository) {
        this.utenteRepository = utenteRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        Utente utente = utenteRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new UsernameNotFoundException("Credenziali non valide."));

        return User.withUsername(utente.getEmail())
                .password(utente.getPassword())
                .authorities("ROLE_" + utente.getRuolo().name())
                .build();
    }
}
