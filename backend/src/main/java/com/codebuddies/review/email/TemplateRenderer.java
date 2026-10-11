package com.codebuddies.review.email;

import org.springframework.stereotype.Service;
import org.thymeleaf.TemplateEngine;
import org.thymeleaf.context.Context;
import java.util.Map;

/**
 * Renders email templates using Thymeleaf.
 */
@Service
public class TemplateRenderer {

    private final TemplateEngine templateEngine;

    public TemplateRenderer(TemplateEngine templateEngine) {
        this.templateEngine = templateEngine;
    }

    /**
     * Render an email template with the given variables.
     *
     * @param template  template name (e.g., "password-reset", "notification")
     * @param variables template variables
     * @return rendered HTML content
     */
    public String render(String template, Map<String, Object> variables) {
        Context context = new Context();
        context.setVariables(variables);
        return templateEngine.process("email/" + template, context);
    }
}
