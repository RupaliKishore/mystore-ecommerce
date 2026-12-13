package com.order.service.client;

import org.springframework.http.HttpStatus;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Converts a failed call to another service into an error the caller's client understands. */
public final class RemoteErrors
{
    private static final Pattern MESSAGE = Pattern.compile("\"message\"\\s*:\\s*\"([^\"]*)\"");

    private RemoteErrors()
    {
    }

    public static ResponseStatusException translate(RuntimeException ex, String service)
    {
        if (ex instanceof RestClientResponseException response)
        {
            Matcher m = MESSAGE.matcher(response.getResponseBodyAsString());
            String message = m.find() ? m.group(1) : service + " returned " + response.getStatusText();
            return new ResponseStatusException(response.getStatusCode(), message);
        }
        return new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, service + " is unavailable");
    }
}
