package pl.eduevent.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI eduEventOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("EduEvent API")
                        .description("REST API systemu do zarządzania akademickimi wydarzeniami edukacyjnymi i naukowymi.")
                        .version("0.1.0"));
    }
}
