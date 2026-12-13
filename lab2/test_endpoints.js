"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const { app } = require("./server");

async function runTests() {
  const PORT = 3099;
  const server = http.createServer(app);

  await new Promise((resolve) => server.listen(PORT, resolve));
  console.log(`Test server running on port ${PORT}\n`);

  let sessionCookie = "";

  function request(method, reqPath, body = null, customHeaders = {}) {
    return new Promise((resolve, reject) => {
      const headers = { ...customHeaders };
      if (sessionCookie) {
        headers.Cookie = sessionCookie;
      }

      let payload = null;
      if (body !== null && !Buffer.isBuffer(body)) {
        payload = JSON.stringify(body);
        headers["Content-Type"] = "application/json";
        headers["Content-Length"] = Buffer.byteLength(payload);
      } else if (Buffer.isBuffer(body)) {
        payload = body;
        headers["Content-Length"] = payload.length;
      }

      const req = http.request(
        {
          hostname: "localhost",
          port: PORT,
          path: reqPath,
          method,
          headers,
        },
        (res) => {
          const setCookie = res.headers["set-cookie"];
          if (setCookie && setCookie.length > 0) {
            sessionCookie = setCookie.map((c) => c.split(";")[0]).join("; ");
          }

          let data = "";
          res.on("data", (chunk) => (data += chunk));
          res.on("end", () => {
            let parsed = data;
            try {
              parsed = JSON.parse(data);
            } catch (e) {}
            resolve({ status: res.statusCode, body: parsed });
          });
        }
      );

      req.on("error", reject);
      if (payload) {
        req.write(payload);
      }
      req.end();
    });
  }

  let passed = 0;
  let failed = 0;

  function assert(condition, testName) {
    if (condition) {
      console.log(`[PASS] ${testName}`);
      passed++;
    } else {
      console.error(`[FAIL] ${testName}`);
      failed++;
    }
  }

  const uploadedFilesToClean = [];

  try {
    // 1. Unauthenticated access must return 401
    console.log("--- Testing 401 Enforcement ---");
    for (const ep of [
      ["GET", "/test/info"],
      ["GET", "/user/list"],
      ["GET", "/user/57231f1a30e4351f4e9f4bd7"],
      ["GET", "/photosOfUser/57231f1a30e4351f4e9f4bd7"],
      ["GET", "/user/counts"],
      ["GET", "/commentsOfUser/57231f1a30e4351f4e9f4bd7"],
      ["POST", "/commentsOfPhoto/57231f1a30e4351f4e9f4bdd", { comment: "hi" }],
      ["POST", "/photos/new"],
    ]) {
      const r = await request(ep[0], ep[1], ep[2] || null);
      assert(r.status === 401, `${ep[0]} ${ep[1]} returns 401 when not logged in`);
    }

    // Logout when not logged in -> 400
    const unauthLogout = await request("POST", "/admin/logout", {});
    assert(unauthLogout.status === 400, "POST /admin/logout returns 400 when not logged in");

    // 2. Login tests
    console.log("\n--- Testing /admin/login ---");
    const badUserLogin = await request("POST", "/admin/login", {
      login_name: "nonexistent",
      password: "weak",
    });
    assert(badUserLogin.status === 400, "POST /admin/login with unknown user returns 400");

    const badPassLogin = await request("POST", "/admin/login", {
      login_name: "kenobi",
      password: "wrongpassword",
    });
    assert(badPassLogin.status === 400, "POST /admin/login with wrong password returns 400");

    const goodLogin = await request("POST", "/admin/login", {
      login_name: "kenobi",
      password: "weak",
    });
    assert(goodLogin.status === 200, "POST /admin/login with valid credentials returns 200");
    assert(
      goodLogin.body && goodLogin.body._id && goodLogin.body.password === undefined,
      "Login response contains _id and omits password"
    );

    // 3. Authenticated Lab 2 endpoints
    console.log("\n--- Testing Authenticated Endpoints ---");
    const testInfo = await request("GET", "/test/info");
    assert(testInfo.status === 200 && testInfo.body._id, "GET /test/info returns 200");

    const userList = await request("GET", "/user/list");
    assert(
      userList.status === 200 && Array.isArray(userList.body) && userList.body.length > 0,
      "GET /user/list returns 200 with users"
    );
    const firstUser = userList.body[0];
    assert(
      firstUser.password === undefined && firstUser.login_name === undefined,
      "Users in /user/list do NOT expose password or login_name"
    );

    const invalidUser = await request("GET", "/user/invalid_id_123");
    assert(invalidUser.status === 400, "GET /user/invalid_id returns 400");

    const nonExistentUser = await request("GET", "/user/57231f1a30e4351f4e9f4fff");
    assert(nonExistentUser.status === 400, "GET /user/non_existent_id returns 400");

    const johnId = "57231f1a30e4351f4e9f4bdc";
    const johnPhotos = await request("GET", `/photosOfUser/${johnId}`);
    assert(
      johnPhotos.status === 200 && johnPhotos.body.length > 0,
      "GET /photosOfUser/:id returns 200 with photos"
    );
    const photoId = johnPhotos.body[0]._id;

    // 4. Problem 2: New Comments
    console.log("\n--- Testing /commentsOfPhoto/:photo_id ---");
    const emptyComment = await request("POST", `/commentsOfPhoto/${photoId}`, {
      comment: "   ",
    });
    assert(emptyComment.status === 400, "Empty comment rejected with 400");

    const validComment = await request("POST", `/commentsOfPhoto/${photoId}`, {
      comment: "Nice photo from automated test!",
    });
    assert(validComment.status === 200, "Valid comment returns 200");
    assert(
      validComment.body.comment === "Nice photo from automated test!" &&
        validComment.body.user &&
        validComment.body.user._id === goodLogin.body._id,
      "Created comment has text and logged-in user info"
    );

    const updatedJohnPhotos = await request("GET", `/photosOfUser/${johnId}`);
    assert(
      updatedJohnPhotos.body[0].comments.some(
        (c) => c.comment === "Nice photo from automated test!"
      ),
      "New comment appears in GET /photosOfUser/:id"
    );

    // 5. Problem 3: Photo Uploading
    console.log("\n--- Testing /photos/new ---");
    const noFileUpload = await request("POST", "/photos/new", {});
    assert(noFileUpload.status === 400, "POST /photos/new without file returns 400");

    const boundary = "----TestBoundary7MA4YWxkTrZu0gW";
    const fakeJpgBytes = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    const multipartBody = Buffer.concat([
      Buffer.from(
        `--${boundary}\r\n` +
          `Content-Disposition: form-data; name="uploadedphoto"; filename="test.jpg"\r\n` +
          `Content-Type: image/jpeg\r\n\r\n`
      ),
      fakeJpgBytes,
      Buffer.from(`\r\n--${boundary}--\r\n`),
    ]);

    const uploadRes = await request("POST", "/photos/new", multipartBody, {
      "Content-Type": `multipart/form-data; boundary=${boundary}`,
    });
    assert(uploadRes.status === 200, "POST /photos/new with file returns 200");
    assert(
      uploadRes.body &&
        uploadRes.body.file_name &&
        uploadRes.body.user_id === goodLogin.body._id,
      "Uploaded photo response includes generated file_name and user_id"
    );
    if (uploadRes.body && uploadRes.body.file_name) {
      uploadedFilesToClean.push(uploadRes.body.file_name);
      const savedPath = path.join(__dirname, "images", uploadRes.body.file_name);
      assert(fs.existsSync(savedPath), "Uploaded image file exists in images/ directory");
    }

    // 6. Problem 4: Registration & Login with newly registered user
    console.log("\n--- Testing /user (Registration) ---");
    const dupUser = await request("POST", "/user", {
      login_name: "kenobi",
      password: "secret",
      first_name: "Rey",
      last_name: "Kenobi",
    });
    assert(dupUser.status === 400, "Duplicate login_name rejected with 400");

    const missingFirst = await request("POST", "/user", {
      login_name: "newuser",
      password: "secret",
      first_name: "",
      last_name: "Tester",
    });
    assert(missingFirst.status === 400, "Empty first_name rejected with 400");

    const regRes = await request("POST", "/user", {
      login_name: "skywalker",
      password: "forcepassword",
      first_name: "Luke",
      last_name: "Skywalker",
      location: "Tatooine",
      description: "Jedi Knight",
      occupation: "Jedi",
    });
    assert(regRes.status === 200, "Valid user registration returns 200");
    assert(
      regRes.body.login_name === "skywalker" && regRes.body.password === undefined,
      "Registered response includes login_name and omits password"
    );

    // Logout & login as newly registered user
    const logoutRes = await request("POST", "/admin/logout", {});
    assert(logoutRes.status === 200, "POST /admin/logout returns 200");
    sessionCookie = "";

    const postLogoutCheck = await request("GET", "/user/list");
    assert(postLogoutCheck.status === 401, "Requests after logout return 401");

    const newUserLogin = await request("POST", "/admin/login", {
      login_name: "skywalker",
      password: "forcepassword",
    });
    assert(newUserLogin.status === 200, "Newly registered user can log in");

    console.log(`\n========================================`);
    console.log(`Test Results: ${passed} Passed, ${failed} Failed`);
    console.log(`========================================\n`);

    server.close();
    process.exit(failed > 0 ? 1 : 0);
  } catch (err) {
    console.error("Test execution error:", err);
    server.close();
    process.exit(1);
  } finally {
    for (const fileName of uploadedFilesToClean) {
      const p = path.join(__dirname, "images", fileName);
      if (fs.existsSync(p)) {
        fs.unlinkSync(p);
      }
    }
  }
}

runTests();
