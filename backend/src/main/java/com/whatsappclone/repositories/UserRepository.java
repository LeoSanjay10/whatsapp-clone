package com.whatsappclone.repositories;

import com.whatsappclone.entities.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

// [COMPLETE] Repository pattern via Spring Data JPA.
public interface UserRepository extends JpaRepository<User, UUID> {
    Optional<User> findByEmail(String email);
    Optional<User> findByUsername(String username);
    boolean existsByEmail(String email);
    boolean existsByUsername(String username);
    List<User> findTop20ByUsernameContainingIgnoreCaseOrEmailContainingIgnoreCase(String u, String e);
}
