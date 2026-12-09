package com.project.API.user;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;

// Keeps the admin account in step with EMAIL_ADMIN / PASSWORD_ADMIN on every
// startup. Those values live in SSM; the account used to be created once and
// never touched again, so rotating the password in SSM left the database with
// the old hash and the admin locked out.
@Component
public class AdminSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminSeeder.class);

    private final UserRepository userRepository;
    private final BCryptPasswordEncoder passwordEncoder;

    @Value("${email.admin}")
    private String emailAdmin;

    @Value("${password.admin}")
    private String adminPassword;


    public AdminSeeder(UserRepository userRepository, BCryptPasswordEncoder passwordEncoder){
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args){
        userRepository.findByEmail(emailAdmin).ifPresentOrElse(admin -> {
            boolean changed = false;
            if (!passwordEncoder.matches(adminPassword, admin.getPassword())) {
                admin.setPassword(passwordEncoder.encode(adminPassword));
                changed = true;
            }
            if (admin.getRole() != Role.ADMIN) {
                admin.setRole(Role.ADMIN);
                changed = true;
            }
            if (changed) {
                userRepository.save(admin);
                log.info("Admin account synced with configured credentials");
            }
        }, () -> {
            User admin = new User("admin", "admin", emailAdmin, passwordEncoder.encode(adminPassword));
            admin.setRole(Role.ADMIN);
            userRepository.save(admin);
            log.info("Admin account created");
        });
    }
}
