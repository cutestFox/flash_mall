package com.mall.infra.config;

import org.redisson.Redisson;
import org.redisson.api.RedissonClient;
import org.redisson.config.Config;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RedissonConfig {

    private static final Logger log = LoggerFactory.getLogger(RedissonConfig.class);

    @Bean
    public RedissonClient redissonClient() {
        try {
            String addr = System.getenv().getOrDefault("REDIS_URL", "redis://redis:6379");
            if (!addr.startsWith("redis://") && !addr.startsWith("rediss://")) {
                addr = "redis://" + addr;
            }
            Config config = new Config();
            config.useSingleServer().setAddress(addr)
                    .setConnectionPoolSize(4)
                    .setConnectionMinimumIdleSize(2)
                    .setConnectTimeout(3000)
                    .setTimeout(3000)
                    .setRetryAttempts(1);
            return Redisson.create(config);
        } catch (Exception e) {
            log.warn("Redis not available, seckill will use local locking: {}", e.getMessage());
            return null;
        }
    }
}
