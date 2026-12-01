package pl.eduevent.users.application;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import pl.eduevent.users.PostgresIntegrationTest;
import pl.eduevent.users.api.IAuth;
import pl.eduevent.users.api.RegisterRequest;

@SpringBootTest
@ActiveProfiles("standalone")
class StandaloneCompatibilityIT extends PostgresIntegrationTest {
    @Autowired private IAuth auth;
    @Autowired private JdbcTemplate sql;

    @Test
    void originalStandaloneSchemaStillSupportsRegistrationAndSessions() {
        String password = "standalone test password";
        var account = auth.register(new RegisterRequest("alice", password, "Alice", "Green", "alice@example.org"));
        var session = auth.login(account.login(), password);
        assertThat(auth.validateSession(session.sessionId()).id()).isEqualTo(account.id());
        assertThat(sql.queryForObject("select version from flyway_schema_history where success", String.class))
                .isEqualTo("1");
    }
}
