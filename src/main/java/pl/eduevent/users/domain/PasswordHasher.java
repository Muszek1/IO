package pl.eduevent.users.domain;

import java.util.Objects;
import org.springframework.security.crypto.password.PasswordEncoder;

public final class PasswordHasher {
    private final PasswordEncoder encoder;

    public PasswordHasher(PasswordEncoder encoder) {
        this.encoder = Objects.requireNonNull(encoder);
    }

    public String toHash(String password) {
        return encoder.encode(UserValidation.password(password));
    }

    public boolean verifyPassword(String password, String hash) {
        return UserValidation.canVerifyPassword(password) && encoder.matches(password, hash);
    }
}
