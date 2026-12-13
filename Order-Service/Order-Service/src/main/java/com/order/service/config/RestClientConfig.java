package com.order.service.config;

import org.springframework.cloud.client.loadbalancer.LoadBalanced;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestClient;

@Configuration
public class RestClientConfig
{
    /** Lets us call other services by their Eureka name, e.g. http://Product-Service/... */
    @Bean
    @LoadBalanced
    public RestClient.Builder loadBalancedRestClientBuilder()
    {
        return RestClient.builder();
    }
}
