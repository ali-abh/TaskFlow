from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

User = get_user_model()


class RegisterTests(APITestCase):
    url = reverse("register")

    def test_register_success(self):
        payload = {
            "username": "ali",
            "email": "ali@example.com",
            "password": "SecurePass123!",
            "password_confirm": "SecurePass123!",
            "first_name": "Ali",
            "last_name": "Aboohamze",
        }
        res = self.client.post(self.url, payload, format="json")
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertTrue(res.data["success"])
        self.assertEqual(res.data["username"], "ali")
        self.assertTrue(User.objects.filter(username="ali").exists())

    def test_register_password_mismatch(self):
        payload = {
            "username": "ali",
            "password": "SecurePass123!",
            "password_confirm": "Different123!",
        }
        res = self.client.post(self.url, payload, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(res.data["success"])
        self.assertEqual(res.data["error"]["code"], "validation_error")
        self.assertIn("password_confirm", res.data["error"]["details"])

    def test_register_duplicate_username(self):
        User.objects.create_user(username="ali", password="SecurePass123!")
        payload = {
            "username": "ali",
            "password": "SecurePass123!",
            "password_confirm": "SecurePass123!",
        }
        res = self.client.post(self.url, payload, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("username", res.data["error"]["details"])

    def test_register_short_username(self):
        payload = {
            "username": "ab",
            "password": "SecurePass123!",
            "password_confirm": "SecurePass123!",
        }
        res = self.client.post(self.url, payload, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)


class AuthMeTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="ali", password="SecurePass123!", email="ali@example.com"
        )

    def test_me_authenticated(self):
        self.client.force_authenticate(user=self.user)
        res = self.client.get(reverse("me"))
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["username"], "ali")

    def test_me_unauthenticated(self):
        res = self.client.get(reverse("me"))
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(res.data["error"]["code"], "not_authenticated")


class LoginTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="ali", password="SecurePass123!")

    def test_login_success(self):
        res = self.client.post(
            reverse("token_obtain_pair"),
            {"username": "ali", "password": "SecurePass123!"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertIn("access", res.data)
        self.assertIn("refresh", res.data)

    def test_login_wrong_password(self):
        res = self.client.post(
            reverse("token_obtain_pair"),
            {"username": "ali", "password": "wrong"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)
