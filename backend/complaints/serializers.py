"""
Serializers for Municipal Complaint Management System (MCMS).
Implements validation and data serialization per SRS FR-01 through FR-09.
"""

import re
from rest_framework import serializers
from .models import Citizen, Department, Staff, Complaint, WorkOrder, DecisionAuditLog

CONTROL_CHARS_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")
SCRIPT_STYLE_RE = re.compile(r"<(script|style)[^>]*>.*?</\1>", re.IGNORECASE | re.DOTALL)
HTML_TAG_RE = re.compile(r"<[^>]+>")
PAK_PHONE_RE = re.compile(r"^((\+92)|(0092)|(0))?3[0-9]{9}$")
PERSON_NAME_RE = re.compile(r"^[A-Za-z][A-Za-z\s.'-]{1,98}[A-Za-z.]$")


def sanitize_text(value, max_len=500, allow_newlines=False):
    """Strip HTML/scripts, control chars, and collapse excess whitespace."""
    if value is None:
        return ""
    if not isinstance(value, str):
        value = str(value)
    cleaned = CONTROL_CHARS_RE.sub("", value)
    cleaned = SCRIPT_STYLE_RE.sub("", cleaned)
    cleaned = HTML_TAG_RE.sub("", cleaned)
    if allow_newlines:
        cleaned = cleaned.replace("\r\n", "\n")
        cleaned = re.sub(r"[^\S\n]+", " ", cleaned)
        cleaned = re.sub(r"\n{3,}", "\n\n", cleaned)
    else:
        cleaned = re.sub(r"\s+", " ", cleaned)
    return cleaned.strip()[:max_len]


def normalize_phone(value):
    """Keep only phone-safe characters and validate Pakistani mobile format."""
    if not isinstance(value, str):
        raise serializers.ValidationError("Phone number must be text.")
    cleaned = re.sub(r"[^0-9+\-\s]", "", value).strip()
    compact = re.sub(r"[\s\-]", "", cleaned)
    digits_only = compact.lstrip("+")
    if len(digits_only) < 8 or len(digits_only) > 15:
        raise serializers.ValidationError(
            "Phone number must contain between 8 and 15 digits."
        )
    if not PAK_PHONE_RE.match(compact) and not re.match(r"\+?[0-9]{8,15}$", compact):
        raise serializers.ValidationError(
            "Enter a valid Pakistani mobile number (e.g., 0300-1234567 or +923001234567)."
        )
    return cleaned[:20]


class CitizenSerializer(serializers.ModelSerializer):
    class Meta:
        model = Citizen
        fields = ["citizen_id", "name", "phone", "address", "created_at"]
        read_only_fields = ["citizen_id", "created_at"]

    def validate_name(self, value):
        cleaned = sanitize_text(value, max_len=100)
        if len(cleaned) < 3 or not PERSON_NAME_RE.match(cleaned):
            raise serializers.ValidationError(
                "Name must be 3–100 characters and contain only letters, spaces, dots, hyphens, or apostrophes."
            )
        return cleaned

    def validate_phone(self, value):
        return normalize_phone(value)

    def validate_address(self, value):
        cleaned = sanitize_text(value, max_len=300)
        if len(cleaned) < 5:
            raise serializers.ValidationError(
                "Address must be at least 5 characters long."
            )
        return cleaned


DEPARTMENT_KEYWORDS_MAP = {
    1: [
        "Water Pipeline Burst",
        "Sewage Overflow on Main Road",
        "Contaminated Drinking Line",
        "Broken Main Trunk Line",
        "Low Line Pressure",
    ],
    2: [
        "Dangerous Deep Pothole",
        "Missing Manhole Cover",
        "Sunken Asphalt Paving",
        "Broken Road Median & Curb",
        "Damaged Storm Drain Grating",
    ],
    3: [
        "Overflowing Kachra Kundi",
        "Illegal Construction Debris Dumping",
        "Uncollected Market Refuse",
        "Dead Animal Removal",
        "Drainage Silt Accumulation",
    ],
    4: [
        "Exposed Live Electric Cable",
        "Entire Street Blackout",
        "Leaning Utility Pole Hazard",
        "Faulty Sodium Lamp Fitting",
        "Transformer Sparking",
    ],
    5: [
        "Dengue & Malaria Fumigation Request",
        "Stagnant Rainwater Pool",
        "Open Gutter Larvae Infestation",
        "Rodent Outbreak in Commercial Zone",
        "Hazardous Medical Waste Dumping",
    ],
    6: [
        "Fallen Neem Tree Blocking Traffic",
        "Damaged Children Swing in Public Park",
        "Overgrown Median Greenery Obscuring Vision",
        "Broken Park Boundary Wall",
        "Park Pathway Erosion",
    ],
}


class DepartmentSerializer(serializers.ModelSerializer):
    staff_count = serializers.SerializerMethodField()
    active_complaints = serializers.SerializerMethodField()
    category_keywords = serializers.SerializerMethodField()
    categories = serializers.SerializerMethodField()

    class Meta:
        model = Department
        fields = [
            "department_id",
            "department_name",
            "office_location",
            "staff_count",
            "active_complaints",
            "category_keywords",
            "categories",
        ]

    def get_staff_count(self, obj):
        return obj.staff_members.count()

    def get_active_complaints(self, obj):
        return obj.complaints.exclude(
            status__in=[
                Complaint.STATUS_RESOLVED,
                Complaint.STATUS_VERIFIED,
                Complaint.STATUS_CLOSED,
            ]
        ).count()

    def get_category_keywords(self, obj):
        return DEPARTMENT_KEYWORDS_MAP.get(obj.department_id, [])

    def get_categories(self, obj):
        return DEPARTMENT_KEYWORDS_MAP.get(obj.department_id, [])


class StaffSerializer(serializers.ModelSerializer):
    department_id = serializers.ReadOnlyField(source="department.department_id")
    department_name = serializers.ReadOnlyField(source="department.department_name")

    class Meta:
        model = Staff
        fields = [
            "staff_id",
            "department",
            "department_id",
            "department_name",
            "name",
            "phone",
            "designation",
            "is_active",
        ]


class WorkOrderSerializer(serializers.ModelSerializer):
    complaint_id = serializers.ReadOnlyField(source="complaint.complaint_id")
    staff_id = serializers.ReadOnlyField(source="staff.staff_id")
    staff_name = serializers.ReadOnlyField(source="staff.name")
    staff_phone = serializers.ReadOnlyField(source="staff.phone")
    department_name = serializers.ReadOnlyField(
        source="staff.department.department_name"
    )
    complaint_category = serializers.ReadOnlyField(source="complaint.category")
    complaint_location = serializers.ReadOnlyField(source="complaint.location")

    class Meta:
        model = WorkOrder
        fields = [
            "work_order_id",
            "complaint",
            "complaint_id",
            "staff",
            "staff_id",
            "staff_name",
            "staff_phone",
            "department_name",
            "complaint_category",
            "complaint_location",
            "assigned_date",
            "completion_date",
            "work_status",
            "action_taken",
        ]
        read_only_fields = ["work_order_id", "assigned_date"]

    def validate_action_taken(self, value):
        if value is None:
            return value
        return sanitize_text(value, max_len=2000, allow_newlines=True)


class ComplaintSerializer(serializers.ModelSerializer):
    citizen_id = serializers.ReadOnlyField(source="citizen.citizen_id")
    citizen_name = serializers.ReadOnlyField(source="citizen.name")
    citizen_phone = serializers.ReadOnlyField(source="citizen.phone")
    department_id = serializers.ReadOnlyField(source="department.department_id")
    department_name = serializers.ReadOnlyField(source="department.department_name")
    ticket_code = serializers.SerializerMethodField()
    work_orders = WorkOrderSerializer(many=True, read_only=True)

    # Allow writing citizen details directly when creating a complaint (FR-01 + FR-04)
    # Accepts both snake_case and camelCase inputs from frontend
    citizen_name_input = serializers.CharField(write_only=True, required=False)
    citizen_phone_input = serializers.CharField(write_only=True, required=False)
    citizen_address_input = serializers.CharField(write_only=True, required=False)
    citizenName = serializers.CharField(write_only=True, required=False)
    phone = serializers.CharField(write_only=True, required=False)
    address = serializers.CharField(write_only=True, required=False)
    departmentId = serializers.IntegerField(write_only=True, required=False)

    class Meta:
        model = Complaint
        fields = [
            "complaint_id",
            "ticket_code",
            "citizen",
            "citizen_id",
            "citizen_name",
            "citizen_phone",
            "citizen_name_input",
            "citizen_phone_input",
            "citizen_address_input",
            "citizenName",
            "phone",
            "address",
            "department",
            "department_id",
            "departmentId",
            "department_name",
            "complaint_date",
            "category",
            "description",
            "location",
            "status",
            "work_orders",
        ]
        read_only_fields = ["complaint_id", "ticket_code", "complaint_date"]
        extra_kwargs = {
            "citizen": {"required": False, "allow_null": True},
        }

    def get_ticket_code(self, obj):
        return f"CMP-{str(obj.complaint_id).zfill(4)}"

    def to_internal_value(self, data):
        # Normalize frontend camelCase field names to internal serializer fields
        if hasattr(data, "copy"):
            data = data.copy()
        else:
            data = dict(data)

        if "departmentId" in data and "department" not in data:
            data["department"] = data["departmentId"]
        if "citizenId" in data and "citizen" not in data:
            data["citizen"] = data["citizenId"]

        return super().to_internal_value(data)

    def validate_category(self, value):
        cleaned = sanitize_text(value, max_len=100)
        if len(cleaned) < 2:
            raise serializers.ValidationError("Category must be at least 2 characters.")
        return cleaned

    def validate_description(self, value):
        cleaned = sanitize_text(value, max_len=2000, allow_newlines=True)
        if len(cleaned) < 10:
            raise serializers.ValidationError(
                "Complaint narrative must be at least 10 characters long (FR-02)."
            )
        return cleaned

    def validate_location(self, value):
        cleaned = sanitize_text(value, max_len=255)
        if len(cleaned) < 5:
            raise serializers.ValidationError(
                "Location must be at least 5 characters long (FR-02)."
            )
        return cleaned

    def validate_citizen_name_input(self, value):
        return sanitize_text(value, max_len=100)

    def validate_citizenName(self, value):
        return sanitize_text(value, max_len=100)

    def validate_citizen_phone_input(self, value):
        return normalize_phone(value)

    def validate_phone(self, value):
        return normalize_phone(value)

    def validate_citizen_address_input(self, value):
        return sanitize_text(value, max_len=300)

    def validate_address(self, value):
        return sanitize_text(value, max_len=300)

    def create(self, validated_data):
        # Extract direct citizen creation inputs if provided (supporting both snake_case and camelCase)
        c_name = (
            validated_data.pop("citizen_name_input", None)
            or validated_data.pop("citizenName", None)
        )
        c_phone = (
            validated_data.pop("citizen_phone_input", None)
            or validated_data.pop("phone", None)
        )
        c_addr = (
            validated_data.pop("citizen_address_input", None)
            or validated_data.pop("address", None)
        )
        c_name = sanitize_text(c_name, max_len=100) if c_name is not None else ""
        c_phone = sanitize_text(c_phone, max_len=20) if c_phone is not None else ""
        c_addr = sanitize_text(c_addr, max_len=300) if c_addr is not None else ""

        dept_id_alt = validated_data.pop("departmentId", None)
        if dept_id_alt and not validated_data.get("department"):
            dept_obj = Department.objects.filter(department_id=dept_id_alt).first()
            if dept_obj:
                validated_data["department"] = dept_obj

        citizen = validated_data.get("citizen")
        if not citizen and c_phone:
            # Check or create citizen atomically (FR-01)
            citizen, _ = Citizen.objects.get_or_create(
                phone=c_phone,
                defaults={
                    "name": c_name or "Citizen",
                    "address": c_addr or "Karachi Municipal Jurisdiction",
                },
            )
            validated_data["citizen"] = citizen

        if not validated_data.get("citizen"):
            raise serializers.ValidationError(
                {"citizen": "Citizen information or registered citizen_id is required."}
            )

        return super().create(validated_data)


class DecisionAuditLogSerializer(serializers.ModelSerializer):
    complaint_id = serializers.ReadOnlyField(source="complaint.complaint_id")
    work_order_id = serializers.ReadOnlyField(source="work_order.work_order_id")
    decided_by_staff_id = serializers.ReadOnlyField(
        source="decided_by_staff.staff_id"
    )
    complaint_category = serializers.ReadOnlyField(source="complaint.category")
    decided_by_name = serializers.ReadOnlyField(source="decided_by_staff.name")

    class Meta:
        model = DecisionAuditLog
        fields = [
            "audit_id",
            "complaint",
            "complaint_id",
            "complaint_category",
            "work_order",
            "work_order_id",
            "alert_type",
            "explanation",
            "suggested_action",
            "supervisor_decision",
            "decided_by_staff",
            "decided_by_staff_id",
            "decided_by_name",
            "decision_timestamp",
            "created_at",
        ]
        read_only_fields = ["audit_id", "created_at"]

    def validate_alert_type(self, value):
        cleaned = sanitize_text(value, max_len=100)
        if not cleaned:
            raise serializers.ValidationError("Alert type cannot be empty.")
        return cleaned

    def validate_explanation(self, value):
        return sanitize_text(value, max_len=2000, allow_newlines=True)

    def validate_suggested_action(self, value):
        return sanitize_text(value, max_len=1000, allow_newlines=True)


class ComplaintValidationSerializer(serializers.Serializer):
    """FR-02: Validates citizen identity and complaint inputs."""

    phone = serializers.CharField(max_length=20)
    description = serializers.CharField(min_length=10, max_length=2000)
    location = serializers.CharField(min_length=5, max_length=255)

    def validate_phone(self, value):
        cleaned = normalize_phone(value)
        if not Citizen.objects.filter(phone=cleaned).exists():
            raise serializers.ValidationError(
                "Unregistered citizen phone. Please register citizen record first (FR-01)."
            )
        return cleaned

    def validate_description(self, value):
        cleaned = sanitize_text(value, max_len=2000, allow_newlines=True)
        if len(cleaned) < 10:
            raise serializers.ValidationError("Description must be at least 10 characters.")
        return cleaned

    def validate_location(self, value):
        cleaned = sanitize_text(value, max_len=255)
        if len(cleaned) < 5:
            raise serializers.ValidationError("Location must be at least 5 characters.")
        return cleaned


class ComplaintCategorizationSerializer(serializers.Serializer):
    """FR-03: Maps complaint categories to appropriate departments."""

    category = serializers.CharField(max_length=100)

    # Categorization routing table matching Karachi municipal responsibilities
    ROUTING_MAP = {
        "water": "Karachi Water & Sewerage",
        "leak": "Karachi Water & Sewerage",
        "contamination": "Karachi Water & Sewerage",
        "pipeline": "Karachi Water & Sewerage",
        "sewage": "Karachi Water & Sewerage",
        "burst": "Karachi Water & Sewerage",
        "pothole": "Roads & Civil Infrastructure",
        "road": "Roads & Civil Infrastructure",
        "drain": "Roads & Civil Infrastructure",
        "crossing": "Roads & Civil Infrastructure",
        "manhole": "Roads & Civil Infrastructure",
        "asphalt": "Roads & Civil Infrastructure",
        "garbage": "Solid Waste Management",
        "waste": "Solid Waste Management",
        "debris": "Solid Waste Management",
        "dumpster": "Solid Waste Management",
        "kachra": "Solid Waste Management",
        "rubble": "Solid Waste Management",
        "light": "Street Lighting",
        "lamp": "Street Lighting",
        "wire": "Street Lighting",
        "cable": "Street Lighting",
        "electricity": "Street Lighting",
        "blackout": "Street Lighting",
        "pole": "Street Lighting",
        "transformer": "Street Lighting",
        "mosquito": "Vector & Malaria Control",
        "fumigation": "Vector & Malaria Control",
        "stagnant": "Vector & Malaria Control",
        "dengue": "Vector & Malaria Control",
        "malaria": "Vector & Malaria Control",
        "tree": "Parks & Urban Forestry",
        "park": "Parks & Urban Forestry",
        "playground": "Parks & Urban Forestry",
        "neem": "Parks & Urban Forestry",
        "branch": "Parks & Urban Forestry",
    }

    def get_department(self):
        cat = self.validated_data["category"].lower()
        matched_dept_name = "Karachi Water & Sewerage"
        for keyword, dept_name in self.ROUTING_MAP.items():
            if keyword in cat:
                matched_dept_name = dept_name
                break
        matched_dept = Department.objects.filter(
            department_name__icontains=matched_dept_name
        ).first()
        if not matched_dept:
            matched_dept = Department.objects.first()
        return matched_dept
