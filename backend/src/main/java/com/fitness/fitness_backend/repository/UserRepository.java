package com.fitness.fitness_backend.repository;

<<<<<<< HEAD
import java.util.Optional;

=======
>>>>>>> 12eefaa49260268265b788c1d2298d18db8fe117
import org.springframework.data.jpa.repository.JpaRepository;

import com.fitness.fitness_backend.entity.User;

public interface UserRepository extends JpaRepository<User, Long> {
<<<<<<< HEAD

	Optional<User> findByEmail(String email);

	Optional<User> findByPhone(String phone);

	boolean existsByEmail(String email);

	boolean existsByPhone(String phone);
}
=======
}
>>>>>>> 12eefaa49260268265b788c1d2298d18db8fe117
