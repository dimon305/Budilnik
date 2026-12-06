#include <SDL.h>
#include <GLES/gl.h>

#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <string>
#include <unordered_map>
#include <vector>

namespace {

constexpr float kRoadHalf = 12.0f;
constexpr float kFarZ = -220.0f;
constexpr float kNearZ = 18.0f;
constexpr float kBaseSpeed = 26.0f;
constexpr float kMaxSpeed = 62.0f;
constexpr float kBirdY = 2.6f;
constexpr float kCamY = 5.4f;
constexpr float kCamZ = 10.5f;

struct Vec3 {
    float x = 0.0f;
    float y = 0.0f;
    float z = 0.0f;
};

struct Building {
    float x = 0.0f;
    float z = 0.0f;
    float w = 6.0f;
    float d = 8.0f;
    float h = 10.0f;
    float shade = 0.0f;
    unsigned seed = 0;
};

struct Pylon {
    float x = 0.0f;
    float z = 0.0f;
    bool alive = false;
};

struct StarItem {
    float x = 0.0f;
    float y = 0.0f;
    float z = 0.0f;
    float phase = 0.0f;
    bool alive = false;
};

struct Trail {
    Vec3 pos;
    float age = 0.0f;
    bool alive = false;
};

struct Particle {
    Vec3 pos;
    Vec3 vel;
    float life = 0.0f;
    float maxLife = 1.0f;
    float size = 0.2f;
    bool alive = false;
};

float rnd01(unsigned& s) {
    s = s * 1664525u + 1013904223u;
    return static_cast<float>(s >> 8) / 16777216.0f;
}

float clampf(float v, float lo, float hi) {
    return v < lo ? lo : (v > hi ? hi : v);
}

void frustum(float fovYdeg, float aspect, float zNear, float zFar) {
    const float top = zNear * std::tan(fovYdeg * 3.14159265f / 360.0f);
    glFrustumf(-top * aspect, top * aspect, -top, top, zNear, zFar);
}

void lookAt(const Vec3& eye, const Vec3& center, const Vec3& up) {
    float f[3] = {center.x - eye.x, center.y - eye.y, center.z - eye.z};
    const float fl = std::sqrt(f[0] * f[0] + f[1] * f[1] + f[2] * f[2]);
    f[0] /= fl; f[1] /= fl; f[2] /= fl;
    float s[3] = {f[1] * up.z - f[2] * up.y, f[2] * up.x - f[0] * up.z, f[0] * up.y - f[1] * up.x};
    const float sl = std::sqrt(s[0] * s[0] + s[1] * s[1] + s[2] * s[2]);
    s[0] /= sl; s[1] /= sl; s[2] /= sl;
    float u[3] = {s[1] * f[2] - s[2] * f[1], s[2] * f[0] - s[0] * f[2], s[0] * f[1] - s[1] * f[0]};
    float m[16] = {
        s[0], u[0], -f[0], 0.0f,
        s[1], u[1], -f[1], 0.0f,
        s[2], u[2], -f[2], 0.0f,
        0.0f, 0.0f, 0.0f, 1.0f,
    };
    glMultMatrixf(m);
    glTranslatef(-eye.x, -eye.y, -eye.z);
}

void box(float cx, float cy, float cz, float sx, float sy, float sz) {
    const float hx = sx * 0.5f;
    const float hy = sy * 0.5f;
    const float hz = sz * 0.5f;
    glBegin(GL_QUADS);
    glVertex3f(cx - hx, cy - hy, cz + hz);
    glVertex3f(cx + hx, cy - hy, cz + hz);
    glVertex3f(cx + hx, cy + hy, cz + hz);
    glVertex3f(cx - hx, cy + hy, cz + hz);
    glVertex3f(cx - hx, cy - hy, cz - hz);
    glVertex3f(cx - hx, cy + hy, cz - hz);
    glVertex3f(cx + hx, cy + hy, cz - hz);
    glVertex3f(cx + hx, cy - hy, cz - hz);
    glVertex3f(cx - hx, cy - hy, cz + hz);
    glVertex3f(cx - hx, cy + hy, cz + hz);
    glVertex3f(cx - hx, cy + hy, cz - hz);
    glVertex3f(cx - hx, cy - hy, cz - hz);
    glVertex3f(cx + hx, cy - hy, cz + hz);
    glVertex3f(cx + hx, cy - hy, cz - hz);
    glVertex3f(cx + hx, cy + hy, cz - hz);
    glVertex3f(cx + hx, cy + hy, cz + hz);
    glVertex3f(cx - hx, cy + hy, cz + hz);
    glVertex3f(cx + hx, cy + hy, cz + hz);
    glVertex3f(cx + hx, cy + hy, cz - hz);
    glVertex3f(cx - hx, cy + hy, cz - hz);
    glVertex3f(cx - hx, cy - hy, cz + hz);
    glVertex3f(cx - hx, cy - hy, cz - hz);
    glVertex3f(cx + hx, cy - hy, cz - hz);
    glVertex3f(cx + hx, cy - hy, cz + hz);
    glEnd();
}

void billboard(float cx, float cy, float cz, float size, float r, float g, float b, float a) {
    glDisable(GL_LIGHTING);
    glEnable(GL_BLEND);
    glBlendFunc(GL_SRC_ALPHA, GL_ONE);
    glBegin(GL_QUADS);
    glColor4f(r, g, b, a);
    glVertex3f(cx - size, cy - size, cz);
    glVertex3f(cx + size, cy - size, cz);
    glVertex3f(cx + size, cy + size, cz);
    glVertex3f(cx - size, cy + size, cz);
    glEnd();
    glBlendFunc(GL_SRC_ALPHA, GL_ONE_MINUS_SRC_ALPHA);
    glEnable(GL_LIGHTING);
}

void starPolygon(float cx, float cy, float cz, float radius, float r, float g, float b, float a) {
    glColor4f(r, g, b, a);
    glBegin(GL_TRIANGLE_FAN);
    glVertex3f(cx, cy, cz);
    for (int i = 0; i <= 10; ++i) {
        const float ang = -1.5707963f + static_cast<float>(i) * 0.6283185f;
        const float rad = (i % 2 == 0) ? radius : radius * 0.45f;
        glVertex3f(cx + rad * std::cos(ang), cy + rad * std::sin(ang), cz);
    }
    glEnd();
}

const std::unordered_map<char, const char*>& font3x5() {
    static const std::unordered_map<char, const char*> font = {
        {'0', "111101101101111"}, {'1', "010110010010111"}, {'2', "111001111100111"},
        {'3', "111001111001111"}, {'4', "101101111001001"}, {'5', "111100111001111"},
        {'6', "111100111101111"}, {'7', "111001001010010"}, {'8', "111101111101111"},
        {'9', "111101111001111"}, {'A', "010101111101101"}, {'B', "110101110101110"},
        {'E', "111100110100111"}, {'G', "011100101101011"}, {'M', "101111111101101"},
        {'O', "010101101101010"}, {'P', "111101111100100"}, {'R', "110101110101101"},
        {'S', "011100010001110"}, {'T', "111010010010010"}, {'V', "101101101101010"},
        {' ', "000000000000000"},
    };
    return font;
}

int gHudW = 1280;
int gHudH = 720;

void hudGlyph(char ch, int x, int y, int scale, float r, float g, float b) {
    const auto& font = font3x5();
    auto it = font.find(ch);
    if (it == font.end()) return;
    const char* bits = it->second;
    glColor4f(r, g, b, 1.0f);
    for (int row = 0; row < 5; ++row) {
        for (int col = 0; col < 3; ++col) {
            if (bits[row * 3 + col] == '1') {
                glBegin(GL_QUADS);
                glVertex2f(static_cast<float>(x + col * scale), static_cast<float>(gHudH - y - row * scale));
                glVertex2f(static_cast<float>(x + col * scale + scale), static_cast<float>(gHudH - y - row * scale));
                glVertex2f(static_cast<float>(x + col * scale + scale), static_cast<float>(gHudH - y - row * scale - scale));
                glVertex2f(static_cast<float>(x + col * scale), static_cast<float>(gHudH - y - row * scale - scale));
                glEnd();
            }
        }
    }
}

void hudText(const std::string& text, int centerX, int y, int scale, float r, float g, float b) {
    const int glyphW = 4 * scale;
    int x = centerX - static_cast<int>(text.size() * glyphW) / 2;
    for (char ch : text) {
        hudGlyph(ch, x, y, scale, r, g, b);
        x += glyphW;
    }
}

float loadBest() {
    char* base = SDL_GetPrefPath("dimon", "CarGame");
    if (base == nullptr) return 0.0f;
    const std::string path = std::string(base) + "best3d.txt";
    SDL_free(base);
    FILE* f = fopen(path.c_str(), "r");
    if (f == nullptr) return 0.0f;
    float best = 0.0f;
    if (fscanf(f, "%f", &best) != 1) best = 0.0f;
    fclose(f);
    return best;
}

void saveBest(float best) {
    char* base = SDL_GetPrefPath("dimon", "CarGame");
    if (base == nullptr) return;
    const std::string path = std::string(base) + "best3d.txt";
    SDL_free(base);
    FILE* f = fopen(path.c_str(), "w");
    if (f != nullptr) {
        fprintf(f, "%.0f", best);
        fclose(f);
    }
}

}  // namespace

int main(int argc, char* argv[]) {
    (void)argc;
    (void)argv;

    if (SDL_Init(SDL_INIT_VIDEO) != 0) {
        return 1;
    }
    srand(static_cast<unsigned>(SDL_GetTicks()));

    SDL_GL_SetAttribute(SDL_GL_CONTEXT_PROFILE_MASK, SDL_GL_CONTEXT_PROFILE_ES);
    SDL_GL_SetAttribute(SDL_GL_CONTEXT_MAJOR_VERSION, 1);
    SDL_GL_SetAttribute(SDL_GL_CONTEXT_MINOR_VERSION, 1);
    SDL_GL_SetAttribute(SDL_GL_DOUBLEBUFFER, 1);
    SDL_GL_SetAttribute(SDL_GL_DEPTH_SIZE, 16);

    SDL_Window* window = SDL_CreateWindow("Gonki3D", SDL_WINDOWPOS_CENTERED, SDL_WINDOWPOS_CENTERED,
                                          1280, 720,
                                          SDL_WINDOW_OPENGL | SDL_WINDOW_SHOWN |
                                              SDL_WINDOW_FULLSCREEN_DESKTOP);
    if (window == nullptr) {
        SDL_Quit();
        return 1;
    }
    SDL_GLContext gl = SDL_GL_CreateContext(window);
    if (gl == nullptr) {
        SDL_DestroyWindow(window);
        SDL_Quit();
        return 1;
    }
    SDL_GL_SetSwapInterval(1);

    int drawableW = 1280;
    int drawableH = 720;
    SDL_GL_GetDrawableSize(window, &drawableW, &drawableH);
    const float aspect = static_cast<float>(drawableW) / static_cast<float>(drawableH);
    gHudW = static_cast<int>(720.0f * aspect);
    gHudH = 720;

    glViewport(0, 0, drawableW, drawableH);
    glEnable(GL_DEPTH_TEST);
    glDepthFunc(GL_LEQUAL);
    glEnable(GL_BLEND);
    glBlendFunc(GL_SRC_ALPHA, GL_ONE_MINUS_SRC_ALPHA);

    glEnable(GL_LIGHTING);
    glEnable(GL_LIGHT0);
    glEnable(GL_COLOR_MATERIAL);
    glColorMaterial(GL_FRONT_AND_BACK, GL_AMBIENT_AND_DIFFUSE);
    GLfloat lightDir[4] = {0.25f, 1.0f, 0.35f, 0.0f};
    glLightfv(GL_LIGHT0, GL_POSITION, lightDir);
    GLfloat ambient[4] = {0.34f, 0.36f, 0.52f, 1.0f};
    glLightModelfv(GL_LIGHT_MODEL_AMBIENT, ambient);
    GLfloat diffuse[4] = {0.75f, 0.78f, 0.95f, 1.0f};
    glLightfv(GL_LIGHT0, GL_DIFFUSE, diffuse);

    const GLfloat fogColor[4] = {0.035f, 0.05f, 0.14f, 1.0f};
    glFogfv(GL_FOG_COLOR, fogColor);
    glFogf(GL_FOG_MODE, GL_LINEAR);
    glFogf(GL_FOG_START, 55.0f);
    glFogf(GL_FOG_END, 200.0f);
    glEnable(GL_FOG);

    std::vector<Vec3> skyStars;
    skyStars.reserve(240);
    for (int i = 0; i < 240; ++i) {
        skyStars.push_back({(rand() % 700 - 350) / 1.0f, 20.0f + rand() % 80, -240.0f});
    }

    std::vector<Building> buildings;
    for (int i = 0; i < 44; ++i) {
        Building b;
        const float side = (i % 2 == 0) ? 1.0f : -1.0f;
        b.w = 5.0f + rnd01(b.seed) * 7.0f;
        b.d = 6.0f + rnd01(b.seed) * 10.0f;
        b.h = 6.0f + rnd01(b.seed) * 26.0f;
        b.x = side * (kRoadHalf + 8.0f + rnd01(b.seed) * 26.0f + b.w * 0.5f);
        b.z = kNearZ - static_cast<float>(i) * 14.0f - rnd01(b.seed) * 8.0f;
        b.shade = 0.06f + rnd01(b.seed) * 0.06f;
        buildings.push_back(b);
    }

    std::vector<Pylon> pylons;
    std::vector<StarItem> stars;
    std::vector<Particle> particles(90);
    std::vector<Trail> trails(80);
    int trailIdx = 0;
    float trailTimer = 0.0f;

    float birdX = 0.0f;
    float birdY = kBirdY;
    float targetX = 0.0f;
    float targetY = kBirdY;
    float speed = kBaseSpeed;
    float distance = 0.0f;
    float scroll = 0.0f;
    int starsCollected = 0;
    float best = loadBest();
    float starTimer = 1.0f;
    float pylonTimer = 2.5f;
    float crashTimer = 0.0f;
    float flap = 0.0f;
    bool crashed = false;
    bool running = true;
    Uint32 lastTicks = SDL_GetTicks();

    auto resetGame = [&]() {
        birdX = 0.0f;
        birdY = kBirdY;
        targetX = 0.0f;
        targetY = kBirdY;
        speed = kBaseSpeed;
        distance = 0.0f;
        starsCollected = 0;
        starTimer = 1.0f;
        pylonTimer = 2.5f;
        crashTimer = 0.0f;
        crashed = false;
        pylons.clear();
        stars.clear();
        for (Particle& p : particles) p.alive = false;
    };

    while (running) {
        const Uint32 now = SDL_GetTicks();
        float dt = static_cast<float>(now - lastTicks) / 1000.0f;
        lastTicks = now;
        if (dt > 0.08f) dt = 0.08f;

        SDL_Event event;
        while (SDL_PollEvent(&event)) {
            switch (event.type) {
                case SDL_QUIT:
                    running = false;
                    break;
                case SDL_FINGERDOWN: {
                    if (crashed && crashTimer <= 0.0f) {
                        resetGame();
                        break;
                    }
                    const float nx = event.tfinger.x * 2.0f - 1.0f;
                    const float ny = event.tfinger.y * 2.0f - 1.0f;
                    targetX = nx * (kRoadHalf - 1.5f);
                    targetY = clampf(kBirdY + 5.0f - ny * 4.5f, 1.4f, 8.0f);
                    break;
                }
                case SDL_FINGERMOTION: {
                    const float nx = event.tfinger.x * 2.0f - 1.0f;
                    const float ny = event.tfinger.y * 2.0f - 1.0f;
                    targetX = nx * (kRoadHalf - 1.5f);
                    targetY = clampf(kBirdY + 5.0f - ny * 4.5f, 1.4f, 8.0f);
                    break;
                }
                case SDL_KEYDOWN:
                    if (event.key.keysym.sym == SDLK_LEFT) targetX -= 3.0f;
                    if (event.key.keysym.sym == SDLK_RIGHT) targetX += 3.0f;
                    if (event.key.keysym.sym == SDLK_UP) targetY += 1.0f;
                    if (event.key.keysym.sym == SDLK_DOWN) targetY -= 1.0f;
                    break;
                default:
                    break;
            }
        }

        if (crashed) {
            crashTimer -= dt;
            speed = std::max(0.0f, speed - 40.0f * dt);
        } else {
            speed = kBaseSpeed + distance / 45.0f;
            if (speed > kMaxSpeed) speed = kMaxSpeed;
            distance += speed * dt;
            scroll += speed * dt;
            flap += dt * 9.0f;

            birdX += (targetX - birdX) * (6.0f * dt);
            birdY += (targetY - birdY) * (5.0f * dt);
            birdX = clampf(birdX, -(kRoadHalf - 1.5f), kRoadHalf - 1.5f);
            birdY = clampf(birdY, 1.2f, 8.2f);

            starTimer -= dt;
            if (starTimer <= 0.0f) {
                starTimer = 0.9f + rand() % 12 / 10.0f;
                StarItem s;
                s.x = (rand() % 17 - 8) / 1.0f;
                s.y = 1.8f + rand() % 45 / 10.0f;
                s.z = kFarZ;
                s.phase = rand() % 628 / 100.0f;
                s.alive = true;
                stars.push_back(s);
            }

            pylonTimer -= dt;
            if (pylonTimer <= 0.0f) {
                pylonTimer = 1.6f + rand() % 16 / 10.0f;
                Pylon p;
                p.x = (rand() % 15 - 7) / 1.0f;
                p.z = kFarZ;
                p.alive = true;
                pylons.push_back(p);
            }

            for (StarItem& s : stars) {
                s.z += speed * dt;
                s.phase += dt * 3.0f;
            }
            for (const StarItem& s : stars) {
                if (!s.alive) continue;
                const float dx = birdX - s.x;
                const float dy = birdY - (s.y + std::sin(s.phase) * 0.35f);
                const float dz = 0.0f - s.z;
                if (dx * dx + dy * dy + dz * dz < 3.2f) {
                    starsCollected += 1;
                    s.alive = false;
                    for (int k = 0; k < 14; ++k) {
                        for (Particle& p : particles) {
                            if (p.alive) continue;
                            p.pos = {s.x, s.y + std::sin(s.phase) * 0.35f, s.z};
                            p.vel = {(rand() % 100 - 50) / 30.0f, (rand() % 100 - 20) / 30.0f,
                                     (rand() % 100) / 30.0f};
                            p.life = 0.7f;
                            p.maxLife = 0.7f;
                            p.size = 0.14f + (rand() % 10) / 100.0f;
                            p.alive = true;
                            break;
                        }
                    }
                }
            }

            for (Pylon& p : pylons) {
                p.z += speed * dt;
                if (p.alive && std::fabs(birdX - p.x) < 1.6f && std::fabs(birdY - 1.5f) < 2.2f &&
                    std::fabs(p.z) < 1.4f) {
                    crashed = true;
                    crashTimer = 1.0f;
                    if (distance > best) {
                        best = distance;
                        saveBest(best);
                    }
                }
            }
        }

        stars.erase(std::remove_if(stars.begin(), stars.end(),
                                   [](const StarItem& s) {
                                       return (!s.alive) || s.z > kNearZ;
                                   }),
                    stars.end());
        pylons.erase(std::remove_if(pylons.begin(), pylons.end(),
                                    [](const Pylon& p) {
                                        return !p.alive || p.z > kNearZ;
                                    }),
                     pylons.end());

        for (Particle& p : particles) {
            if (!p.alive) continue;
            p.life -= dt;
            if (p.life <= 0.0f) {
                p.alive = false;
                continue;
            }
            p.pos.x += p.vel.x * dt;
            p.pos.y += p.vel.y * dt;
            p.pos.z += (p.vel.z + speed * 0.6f) * dt;
        }

        trailTimer -= dt;
        if (!crashed && trailTimer <= 0.0f) {
            trailTimer = 0.09f;
            Trail& tl = trails[trailIdx % trails.size()];
            tl.pos = {birdX - 2.3f, birdY - 0.1f, 1.8f};
            tl.age = 0.0f;
            tl.alive = true;
            Trail& tr = trails[(trailIdx + 1) % trails.size()];
            tr.pos = {birdX + 2.3f, birdY - 0.1f, 1.8f};
            tr.age = 0.0f;
            tr.alive = true;
            trailIdx += 2;
        }
        for (Trail& t : trails) {
            if (!t.alive) continue;
            t.age += dt;
            if (t.age > 0.7f) t.alive = false;
            t.pos.z += speed * dt;
        }

        const float birdRoll = clampf((birdX - targetX) * 6.0f, -22.0f, 22.0f);

        glClearColor(fogColor[0], fogColor[1], fogColor[2], 1.0f);
        glClear(GL_COLOR_BUFFER_BIT | GL_DEPTH_BUFFER_BIT);

        glMatrixMode(GL_PROJECTION);
        glLoadIdentity();
        frustum(62.0f, aspect, 0.4f, 300.0f);

        glMatrixMode(GL_MODELVIEW);
        glLoadIdentity();
        lookAt({0.0f, kCamY, kCamZ}, {birdX * 0.3f, 3.0f, -40.0f}, {0.0f, 1.0f, 0.0f});

        glDisable(GL_FOG);
        glDisable(GL_LIGHTING);
        glDepthMask(GL_FALSE);
        glBegin(GL_QUADS);
        glColor4f(0.02f, 0.03f, 0.10f, 1.0f);
        glVertex3f(-400.0f, 95.0f, -250.0f);
        glVertex3f(400.0f, 95.0f, -250.0f);
        glColor4f(0.10f, 0.07f, 0.22f, 1.0f);
        glVertex3f(400.0f, 0.0f, -250.0f);
        glVertex3f(-400.0f, 0.0f, -250.0f);
        glEnd();

        glEnable(GL_BLEND);
        glBlendFunc(GL_SRC_ALPHA, GL_ONE);
        glPointSize(2.0f);
        glBegin(GL_POINTS);
        glColor4f(0.85f, 0.88f, 1.0f, 0.55f + 0.35f * std::sin(static_cast<float>(now) * 0.0016f));
        for (const Vec3& s : skyStars) {
            glVertex3f(s.x, s.y, s.z);
        }
        glEnd();

        billboard(60.0f, 62.0f, -245.0f, 7.0f, 0.95f, 0.95f, 1.0f, 0.9f);
        billboard(60.0f, 62.0f, -245.0f, 16.0f, 0.5f, 0.55f, 0.9f, 0.25f);
        glBlendFunc(GL_SRC_ALPHA, GL_ONE_MINUS_SRC_ALPHA);
        glDisable(GL_BLEND);
        glDepthMask(GL_TRUE);
        glEnable(GL_FOG);

        glBegin(GL_QUADS);
        glColor3f(0.015f, 0.045f, 0.07f);
        glVertex3f(-500.0f, -0.05f, kNearZ);
        glVertex3f(500.0f, -0.05f, kNearZ);
        glVertex3f(500.0f, -0.05f, kFarZ - 40.0f);
        glVertex3f(-500.0f, -0.05f, kFarZ - 40.0f);
        glEnd();

        for (Building& b : buildings) {
            if (!crashed) b.z += speed * dt;
            if (b.z - b.d * 0.5f > kNearZ) {
                const float side = (b.x > 0.0f) ? 1.0f : -1.0f;
                b.z = kFarZ - static_cast<float>(rand() % 60);
                b.h = 6.0f + rand() % 26;
                b.w = 5.0f + rand() % 7;
                b.d = 6.0f + rand() % 10;
                b.x = side * (kRoadHalf + 8.0f + rand() % 26 + b.w * 0.5f);
                b.shade = 0.06f + (rand() % 10) / 160.0f;
                b.seed = static_cast<unsigned>(rand());
            }
            glColor3f(b.shade * 0.9f, b.shade, b.shade * 1.5f);
            box(b.x, b.h * 0.5f, b.z, b.w, b.h, b.d);
            glDisable(GL_LIGHTING);
            const float faceX = b.x + ((b.x > 0.0f) ? -b.w * 0.5f - 0.02f : b.w * 0.5f + 0.02f);
            const int rows = static_cast<int>(b.h / 1.6f);
            const int cols = static_cast<int>(b.d / 1.5f);
            for (int r0 = 0; r0 < rows; ++r0) {
                for (int c0 = 0; c0 < cols; ++c0) {
                    const unsigned hsh = b.seed + static_cast<unsigned>(r0 * 31 + c0 * 17);
                    if (hsh % 7 < 2) {
                        const float wz = b.z - b.d * 0.5f + 0.9f + c0 * 1.5f;
                        const float wy = 1.0f + r0 * 1.6f;
                        glColor4f(1.0f, 0.85f, 0.45f, 0.85f);
                        glBegin(GL_QUADS);
                        glVertex3f(faceX, wy, wz);
                        glVertex3f(faceX, wy, wz + 0.55f);
                        glVertex3f(faceX, wy + 0.8f, wz + 0.55f);
                        glVertex3f(faceX, wy + 0.8f, wz);
                        glEnd();
                    }
                }
            }
            glEnable(GL_LIGHTING);
        }

        glDisable(GL_LIGHTING);
        glBegin(GL_QUADS);
        glColor3f(0.10f, 0.11f, 0.17f);
        glVertex3f(-kRoadHalf, 0.0f, kNearZ);
        glVertex3f(kRoadHalf, 0.0f, kNearZ);
        glVertex3f(kRoadHalf, 0.0f, kFarZ);
        glVertex3f(-kRoadHalf, 0.0f, kFarZ);
        glEnd();

        const float dashOffset = std::fmod(scroll, 8.0f);
        glColor4f(0.85f, 0.85f, 0.55f, 0.9f);
        for (float z = kNearZ - dashOffset; z > kFarZ; z -= 8.0f) {
            if (z - 3.0f < kFarZ) break;
            glBegin(GL_QUADS);
            glVertex3f(-0.18f, 0.02f, z);
            glVertex3f(0.18f, 0.02f, z);
            glVertex3f(0.18f, 0.02f, z - 3.0f);
            glVertex3f(-0.18f, 0.02f, z - 3.0f);
            glEnd();
        }
        glColor4f(0.55f, 0.75f, 1.0f, 0.8f);
        for (float z = kNearZ; z > kFarZ; z -= 400.0f) {
            glBegin(GL_QUADS);
            glVertex3f(-kRoadHalf + 0.3f, 0.02f, z);
            glVertex3f(-kRoadHalf + 0.75f, 0.02f, z);
            glVertex3f(-kRoadHalf + 0.75f, 0.02f, kFarZ);
            glVertex3f(-kRoadHalf + 0.3f, 0.02f, kFarZ);
            glEnd();
            glBegin(GL_QUADS);
            glVertex3f(kRoadHalf - 0.75f, 0.02f, z);
            glVertex3f(kRoadHalf - 0.3f, 0.02f, z);
            glVertex3f(kRoadHalf - 0.3f, 0.02f, kFarZ);
            glVertex3f(kRoadHalf - 0.75f, 0.02f, kFarZ);
            glEnd();
        }

        glEnable(GL_LIGHTING);
        for (float lx = -kRoadHalf - 1.2f; lx <= kRoadHalf + 1.2f; lx += kRoadHalf * 2.0f + 2.4f) {
            glColor3f(0.12f, 0.13f, 0.2f);
            for (float z = kNearZ - std::fmod(scroll, 42.0f); z > kFarZ; z -= 42.0f) {
                box(lx, 3.0f, z, 0.22f, 6.0f, 0.22f);
                box(lx + (lx > 0.0f ? -0.8f : 0.8f), 5.95f, z, 1.8f, 0.15f, 0.15f);
                glDisable(GL_LIGHTING);
                glColor3f(1.0f, 0.9f, 0.6f);
                box(lx + (lx > 0.0f ? -1.6f : 1.6f), 5.8f, z, 0.5f, 0.18f, 0.35f);
                glEnable(GL_LIGHTING);
                glDisable(GL_LIGHTING);
                billboard(lx + (lx > 0.0f ? -1.6f : 1.6f), 5.8f, z,
                          1.6f + 0.2f * std::sin(static_cast<float>(now) * 0.002f + z),
                          1.0f, 0.85f, 0.5f, 0.28f);
                glEnable(GL_LIGHTING);
            }
        }
        glDisable(GL_LIGHTING);

        for (const Pylon& p : pylons) {
            if (!p.alive) continue;
            glEnable(GL_LIGHTING);
            glColor3f(0.25f, 0.16f, 0.12f);
            box(p.x, 1.5f, p.z, 1.1f, 3.0f, 1.1f);
            glDisable(GL_LIGHTING);
            glColor3f(1.0f, 0.25f, 0.2f);
            box(p.x, 3.15f, p.z, 0.7f, 0.25f, 0.7f);
            billboard(p.x, 3.15f, p.z, 1.5f, 1.0f, 0.2f, 0.15f, 0.5f);
        }

        for (const StarItem& s : stars) {
            if (!s.alive) continue;
            const float y = s.y + std::sin(s.phase) * 0.35f;
            billboard(s.x, y, s.z, 2.0f + 0.3f * std::sin(s.phase * 2.0f), 1.0f, 0.85f, 0.3f, 0.4f);
            glPushMatrix();
            glTranslatef(s.x, y, s.z);
            glRotatef(s.phase * 40.0f, 0.0f, 1.0f, 0.0f);
            glDisable(GL_LIGHTING);
            starPolygon(0.0f, 0.0f, 0.0f, 0.85f, 1.0f, 0.88f, 0.35f, 1.0f);
            starPolygon(0.0f, 0.0f, -0.001f, 0.5f, 1.0f, 1.0f, 0.85f, 1.0f);
            glEnable(GL_LIGHTING);
            glPopMatrix();
        }

        glEnable(GL_BLEND);
        glBlendFunc(GL_SRC_ALPHA, GL_ONE);
        for (const Trail& t : trails) {
            if (!t.alive) continue;
            const float a = 0.32f * (1.0f - t.age / 0.7f);
            glColor4f(0.4f, 0.6f, 1.0f, a);
            glBegin(GL_QUADS);
            glVertex3f(t.pos.x - 0.12f, t.pos.y, t.pos.z);
            glVertex3f(t.pos.x + 0.12f, t.pos.y, t.pos.z);
            glVertex3f(t.pos.x + 0.12f, t.pos.y, t.pos.z - 0.7f);
            glVertex3f(t.pos.x - 0.12f, t.pos.y, t.pos.z - 0.7f);
            glEnd();
        }
        for (const Particle& p : particles) {
            if (!p.alive) continue;
            const float a = p.life / p.maxLife;
            glColor4f(1.0f, 0.9f, 0.4f, a);
            glBegin(GL_QUADS);
            glVertex3f(p.pos.x - p.size, p.pos.y - p.size, p.pos.z);
            glVertex3f(p.pos.x + p.size, p.pos.y - p.size, p.pos.z);
            glVertex3f(p.pos.x + p.size, p.pos.y + p.size, p.pos.z);
            glVertex3f(p.pos.x - p.size, p.pos.y + p.size, p.pos.z);
            glEnd();
        }
        glBlendFunc(GL_SRC_ALPHA, GL_ONE_MINUS_SRC_ALPHA);
        glDisable(GL_BLEND);
        glEnable(GL_LIGHTING);

        glPushMatrix();
        glTranslatef(birdX, birdY + std::sin(flap * 0.5f) * 0.15f, 0.0f);
        glRotatef(birdRoll, 0.0f, 0.0f, 1.0f);
        glRotatef(std::sin(flap * 0.35f) * 3.0f, 1.0f, 0.0f, 0.0f);

        glColor3f(0.30f, 0.26f, 0.62f);
        box(0.0f, 0.0f, 0.0f, 0.75f, 0.62f, 2.1f);
        glColor3f(0.55f, 0.50f, 0.90f);
        box(0.0f, -0.18f, 0.25f, 0.5f, 0.3f, 1.3f);
        glColor3f(0.30f, 0.26f, 0.62f);
        box(0.0f, 0.16f, -1.25f, 0.5f, 0.42f, 0.55f);
        glColor3f(0.34f, 0.30f, 0.68f);
        box(0.0f, 0.22f, -1.85f, 0.34f, 0.3f, 0.6f);

        glColor3f(1.0f, 0.62f, 0.2f);
        glBegin(GL_TRIANGLES);
        glVertex3f(0.0f, 0.22f, -2.1f);
        glVertex3f(-0.16f, 0.34f, -2.15f);
        glVertex3f(0.16f, 0.34f, -2.15f);
        glVertex3f(0.0f, 0.22f, -2.1f);
        glVertex3f(0.16f, 0.34f, -2.15f);
        glVertex3f(0.0f, 0.42f, -2.12f);
        glVertex3f(0.0f, 0.22f, -2.1f);
        glVertex3f(0.0f, 0.42f, -2.12f);
        glVertex3f(-0.16f, 0.34f, -2.15f);
        glEnd();

        glColor3f(1.0f, 1.0f, 1.0f);
        box(-0.27f, 0.34f, -1.2f, 0.07f, 0.1f, 0.1f);
        box(0.27f, 0.34f, -1.2f, 0.07f, 0.1f, 0.1f);

        const float wingFlap = std::sin(flap) * 0.55f;
        glPushMatrix();
        glTranslatef(-0.35f, 0.1f, 0.1f);
        glRotatef(wingFlap * 57.29f, 0.0f, 0.0f, 1.0f);
        glColor3f(0.38f, 0.32f, 0.75f);
        box(-1.0f, 0.0f, 0.0f, 1.7f, 0.14f, 0.85f);
        glColor3f(0.24f, 0.20f, 0.5f);
        box(-2.1f, -0.04f, 0.05f, 0.75f, 0.1f, 0.6f);
        glPopMatrix();
        glPushMatrix();
        glTranslatef(0.35f, 0.1f, 0.1f);
        glRotatef(-wingFlap * 57.29f, 0.0f, 0.0f, 1.0f);
        glColor3f(0.38f, 0.32f, 0.75f);
        box(1.0f, 0.0f, 0.0f, 1.7f, 0.14f, 0.85f);
        glColor3f(0.24f, 0.20f, 0.5f);
        box(2.1f, -0.04f, 0.05f, 0.75f, 0.1f, 0.6f);
        glPopMatrix();
        glPopMatrix();

        glDisable(GL_FOG);
        glDisable(GL_LIGHTING);
        glDisable(GL_DEPTH_TEST);
        glMatrixMode(GL_PROJECTION);
        glPushMatrix();
        glLoadIdentity();
        glOrthof(0.0f, static_cast<float>(gHudW), 0.0f, static_cast<float>(gHudH), -1.0f, 1.0f);
        glMatrixMode(GL_MODELVIEW);
        glPushMatrix();
        glLoadIdentity();
        glEnable(GL_BLEND);
        glBlendFunc(GL_SRC_ALPHA, GL_ONE);

        const int meters = static_cast<int>(distance);
        hudText(std::to_string(meters) + " M", gHudW / 2, gHudH - 70, 6, 0.9f, 0.95f, 1.0f);
        hudText("BEST " + std::to_string(static_cast<int>(best)) + " M", gHudW / 2, gHudH - 118, 3,
                0.6f, 0.7f, 0.95f);
        glColor4f(1.0f, 0.88f, 0.35f, 1.0f);
        glBegin(GL_TRIANGLE_FAN);
        glVertex2f(static_cast<float>(gHudW - 150), static_cast<float>(gHudH - 78));
        for (int i = 0; i <= 10; ++i) {
            const float ang = -1.5707963f + static_cast<float>(i) * 0.6283185f;
            const float rad = (i % 2 == 0) ? 22.0f : 10.0f;
            glVertex2f(static_cast<float>(gHudW - 150) + rad * std::cos(ang),
                       static_cast<float>(gHudH - 78) + rad * std::sin(ang));
        }
        glEnd();
        hudText(std::to_string(starsCollected), gHudW - 110, gHudH - 96, 8, 1.0f, 0.9f, 0.4f);

        if (crashed && crashTimer <= 0.0f) {
            glColor4f(0.0f, 0.0f, 0.1f, 0.55f);
            glBegin(GL_QUADS);
            glVertex2f(0.0f, 0.0f);
            glVertex2f(static_cast<float>(gHudW), 0.0f);
            glVertex2f(static_cast<float>(gHudW), static_cast<float>(gHudH));
            glVertex2f(0.0f, static_cast<float>(gHudH));
            glEnd();
            hudText("GAME OVER", gHudW / 2, gHudH / 2 + 90, 10, 1.0f, 0.95f, 1.0f);
            hudText("STARS " + std::to_string(starsCollected), gHudW / 2, gHudH / 2, 5, 1.0f,
                    0.9f, 0.4f);
            hudText("BEST " + std::to_string(static_cast<int>(best)) + " M", gHudW / 2,
                    gHudH / 2 - 60, 4, 0.6f, 0.7f, 0.95f);
            hudText("TAP TO RESTART", gHudW / 2, gHudH / 2 - 160, 4, 0.9f, 0.95f, 1.0f);
        }

        glDisable(GL_BLEND);
        glMatrixMode(GL_PROJECTION);
        glPopMatrix();
        glMatrixMode(GL_MODELVIEW);
        glPopMatrix();
        glEnable(GL_DEPTH_TEST);
        glEnable(GL_FOG);

        SDL_GL_SwapWindow(window);
    }

    SDL_GL_DeleteContext(gl);
    SDL_DestroyWindow(window);
    SDL_Quit();
    return 0;
}
