package pl.eduevent.users.web;

import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import pl.eduevent.users.api.AdminUserDto;
import pl.eduevent.users.api.InvalidInputException;
import pl.eduevent.users.api.IUserProfile;
import pl.eduevent.users.api.Role;

import static org.springframework.http.MediaType.APPLICATION_JSON_VALUE;

@RestController
@RequestMapping("/api/v1/admin/users")
class AdminController {
    private final IUserProfile profiles;

    AdminController(IUserProfile profiles) {
        this.profiles = profiles;
    }

    @GetMapping
    List<AdminUserDto> list(@AuthenticationPrincipal SessionPrincipal caller) {
        return profiles.getAllUsers(caller.sessionId());
    }

    @PatchMapping(value = "/{userId}/role", consumes = APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void changeRole(@AuthenticationPrincipal SessionPrincipal caller, @PathVariable String userId,
                    @RequestBody ChangeRoleRequest request) {
        UUID id = HttpUuid.parse(userId).orElseThrow(() -> new InvalidInputException("Niepoprawny identyfikator konta."));
        profiles.changeUserRole(caller.sessionId(), id, request.role());
    }

    record ChangeRoleRequest(Role role) {}
}
