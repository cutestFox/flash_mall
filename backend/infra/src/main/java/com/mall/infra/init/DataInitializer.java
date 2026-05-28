package com.mall.infra.init;

import com.mall.infra.entity.Product;
import com.mall.infra.entity.User;
import com.mall.infra.repository.ProductRepository;
import com.mall.infra.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(ProductRepository productRepository,
                           UserRepository userRepository,
                           PasswordEncoder passwordEncoder) {
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (userRepository.count() == 0) {
            userRepository.save(new User("admin", passwordEncoder.encode("admin123"), "admin@mall.com"));
            userRepository.save(new User("test", passwordEncoder.encode("test123"), "test@mall.com"));
            log.info("已创建默认账户: admin/admin123, test/test123");
        }

        if (productRepository.count() == 0) {
            List<Product> products = List.of(
                    new Product("Apple iPhone 16 Pro Max 256GB", new BigDecimal("9999"), 100),
                    new Product("华为 Mate 70 Pro+ 512GB", new BigDecimal("8999"), 80),
                    new Product("小米 15 Ultra 徕卡影像", new BigDecimal("6999"), 120),
                    new Product("Apple MacBook Air M4 16GB", new BigDecimal("8999"), 50),
                    new Product("Apple AirPods Pro 3 降噪", new BigDecimal("1999"), 200),
                    new Product("Sony PlayStation 6 光驱版", new BigDecimal("4999"), 30),
                    new Product("Samsung Galaxy S25 Ultra", new BigDecimal("9699"), 60),
                    new Product("OPPO Find N5 折叠屏", new BigDecimal("7999"), 40),
                    new Product("vivo X200 Pro 蔡司镜头", new BigDecimal("5999"), 75),
                    new Product("DJI Mini 5 Pro 无人机", new BigDecimal("4999"), 25),
                    new Product("Dyson V15 Detect 吸尘器", new BigDecimal("4999"), 35),
                    new Product("Nintendo Switch 2", new BigDecimal("3499"), 45)
            );
            productRepository.saveAll(products);
            log.info("已初始化 {} 个商品", products.size());
        }
    }
}
