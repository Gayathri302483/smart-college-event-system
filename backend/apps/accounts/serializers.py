from django.contrib.auth import authenticate
from django.db import transaction
from rest_framework import serializers
from .models import StudentProfile, User


class StudentProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = StudentProfile
        fields = ['roll_number', 'department', 'phone', 'year_of_study', 'created_at']
        read_only_fields = ['created_at']


class UserSerializer(serializers.ModelSerializer):
    student_profile = StudentProfileSerializer(read_only=True)

    class Meta:
        model = User
        fields = [
            'id',
            'username',
            'email',
            'full_name',
            'role',
            'is_verified',
            'date_joined',
            'student_profile',
        ]
        read_only_fields = ['id', 'username', 'role', 'is_verified', 'date_joined']


class StudentRegistrationSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=6)
    confirm_password = serializers.CharField(write_only=True, min_length=6, required=False)
    full_name = serializers.CharField(max_length=150)
    roll_number = serializers.CharField(max_length=30)
    department = serializers.CharField(max_length=80)
    phone = serializers.CharField(max_length=20, required=False, allow_blank=True, default='')
    year_of_study = serializers.CharField(max_length=30, required=False, allow_blank=True, default='3rd Year')

    def validate_email(self, value):
        normalized = value.strip().lower()
        if User.objects.filter(email__iexact=normalized).exists():
            raise serializers.ValidationError('An account with this email already exists.')
        return normalized

    def validate_roll_number(self, value):
        normalized = value.strip().upper()
        if StudentProfile.objects.filter(roll_number__iexact=normalized).exists():
            raise serializers.ValidationError('This roll number is already registered.')
        return normalized

    def validate(self, attrs):
        confirm = attrs.get('confirm_password')
        if confirm is not None and attrs['password'] != confirm:
            raise serializers.ValidationError({'confirm_password': 'Passwords do not match.'})
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        validated_data.pop('confirm_password', None)
        email = validated_data['email']
        user = User.objects.create_user(
            username=email,
            email=email,
            password=validated_data['password'],
            full_name=validated_data['full_name'].strip(),
            role=User.Role.STUDENT,
            is_verified=False,
        )
        StudentProfile.objects.create(
            user=user,
            roll_number=validated_data['roll_number'],
            department=validated_data['department'].strip(),
            phone=validated_data.get('phone', '').strip(),
            year_of_study=validated_data.get('year_of_study', '3rd Year').strip() or '3rd Year',
        )
        return user


class LoginSerializer(serializers.Serializer):
    identifier = serializers.CharField(help_text='Email for students or username/email for admins')
    password = serializers.CharField(write_only=True)
    login_type = serializers.ChoiceField(choices=['student', 'admin', 'any'], default='any', required=False)

    def validate(self, attrs):
        identifier = attrs['identifier'].strip()
        password = attrs['password']
        login_type = attrs.get('login_type', 'any')

        user_obj = (
            User.objects.filter(email__iexact=identifier).first()
            or User.objects.filter(username__iexact=identifier).first()
        )
        if not user_obj:
            raise serializers.ValidationError({'detail': 'Invalid credentials. Please check your details.'})

        authenticated = authenticate(username=user_obj.username, password=password)
        if not authenticated:
            raise serializers.ValidationError({'detail': 'Invalid credentials. Please check your password.'})

        if not authenticated.is_active:
            raise serializers.ValidationError({'detail': 'This account has been deactivated.'})

        if login_type == 'admin' and authenticated.role != User.Role.ADMIN and not authenticated.is_superuser:
            raise serializers.ValidationError({'detail': 'Access denied. Administrator credentials required.'})

        if login_type == 'student' and authenticated.role != User.Role.STUDENT:
            raise serializers.ValidationError({'detail': 'Please use the Administrator login tab for admin accounts.'})

        attrs['user'] = authenticated
        return attrs


class ProfileUpdateSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=150)
    roll_number = serializers.CharField(max_length=30, required=False)
    department = serializers.CharField(max_length=80, required=False)
    phone = serializers.CharField(max_length=20, required=False, allow_blank=True)
    year_of_study = serializers.CharField(max_length=30, required=False, allow_blank=True)

    def validate_roll_number(self, value):
        normalized = value.strip().upper()
        user = self.context['request'].user
        if StudentProfile.objects.filter(roll_number__iexact=normalized).exclude(user=user).exists():
            raise serializers.ValidationError('Another student already uses this roll number.')
        return normalized

    @transaction.atomic
    def update(self, instance, validated_data):
        instance.full_name = validated_data.get('full_name', instance.full_name).strip()
        instance.save(update_fields=['full_name'])

        if instance.role == User.Role.STUDENT and hasattr(instance, 'student_profile'):
            profile = instance.student_profile
            if 'roll_number' in validated_data:
                profile.roll_number = validated_data['roll_number']
            if 'department' in validated_data:
                profile.department = validated_data['department'].strip()
            if 'phone' in validated_data:
                profile.phone = validated_data['phone'].strip()
            if 'year_of_study' in validated_data:
                profile.year_of_study = validated_data['year_of_study'].strip()
            profile.save()
        return instance


class AdminStudentListSerializer(serializers.ModelSerializer):
    roll_number = serializers.CharField(source='student_profile.roll_number', read_only=True)
    department = serializers.CharField(source='student_profile.department', read_only=True)
    phone = serializers.CharField(source='student_profile.phone', read_only=True)
    year_of_study = serializers.CharField(source='student_profile.year_of_study', read_only=True)
    registrations_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = User
        fields = [
            'id',
            'email',
            'full_name',
            'is_verified',
            'is_active',
            'date_joined',
            'roll_number',
            'department',
            'phone',
            'year_of_study',
            'registrations_count',
        ]
