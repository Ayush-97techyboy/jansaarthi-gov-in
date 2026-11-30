package com.jansaarthi.app.data

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.BufferedReader
import java.io.InputStreamReader
import java.io.OutputStreamWriter
import java.net.HttpURLConnection
import java.net.URL

data class CivicQuestion(
    val key: String,
    val label: String,
    val promptHi: String,
    val sampleSpeech: String,
    val placeholder: String
)

data class CivicService(
    val id: String,
    val name: String,
    val hindiName: String,
    val department: String,
    val counter: String,
    val checklist: List<String>,
    val questions: List<CivicQuestion>
)

data class ApplicationRecord(
    val key: String,
    val token: String,
    val repCode: String,
    val applicantName: String,
    val maskedAadhaar: String,
    val dob: String,
    val serviceName: String,
    val department: String,
    val counter: String,
    val status: String,
    val requestKind: String,
    val verificationMethod: String,
    val fields: Map<String, String>
)

sealed class LockCheckResult {
    data class Ready(
        val key: String,
        val applicantName: String,
        val dob: String,
        val hasLinkedPhone: Boolean,
        val existingRecord: ApplicationRecord?,
        val serverSynced: Boolean
    ) : LockCheckResult()

    data class Conflict(
        val holder: String
    ) : LockCheckResult()
}

object CivicCatalog {
    val services = listOf(
        CivicService(
            id = "income",
            name = "Income Certificate",
            hindiName = "आय प्रमाण पत्र",
            department = "Revenue / Tehsil Office",
            counter = "Counter 2",
            checklist = listOf(
                "Aadhaar Card (or Voter ID / Ration Card for Sahayak override)",
                "Self-declaration of annual family income"
            ),
            questions = listOf(
                CivicQuestion("village", "Village / Ward", "Apne gaon ya ward ka naam batayein.", "Rampur", "e.g. Rampur"),
                CivicQuestion("annualIncome", "Annual Income (INR)", "Apni saalana parivaar aay batayein.", "65000", "e.g. 65000"),
                CivicQuestion("purpose", "Purpose", "Yeh praman patra kis kaam ke liye chahiye?", "Scholarship", "e.g. Scholarship")
            )
        ),
        CivicService(
            id = "birth",
            name = "Birth Certificate",
            hindiName = "जन्म प्रमाण पत्र",
            department = "Municipal / Gram Panchayat",
            counter = "Counter 1",
            checklist = listOf(
                "Hospital discharge slip or Anganwadi record",
                "Parents' Aadhaar Card"
            ),
            questions = listOf(
                CivicQuestion("village", "Place of Birth", "Janm sthan ya hospital ka naam batayein.", "District Hospital Sitapur", "e.g. Sitapur"),
                CivicQuestion("childName", "Child's Full Name", "Bachche ka poora naam batayein.", "Aarav Kumar", "e.g. Aarav Kumar"),
                CivicQuestion("purpose", "Purpose", "School admission ke liye chahiye ya anya kaam?", "School Admission", "e.g. School Admission")
            )
        ),
        CivicService(
            id = "death",
            name = "Death Certificate",
            hindiName = "मृत्यु प्रमाण पत्र",
            department = "Municipal / Gram Panchayat",
            counter = "Counter 4",
            checklist = listOf(
                "Hospital cause-of-death slip or Panchayat memo",
                "Applicant Aadhaar Card"
            ),
            questions = listOf(
                CivicQuestion("village", "Place of Death / Ward", "Mrityu sthan ya ward ka naam batayein.", "Ward 7 Barabanki", "e.g. Ward 7"),
                CivicQuestion("relation", "Relation", "Aapka unse kya rishta hai?", "Son", "e.g. Son / Spouse"),
                CivicQuestion("purpose", "Purpose", "Kis kaam ke liye chahiye—pension ya bank?", "Pension Claim", "e.g. Pension Claim")
            )
        ),
        CivicService(
            id = "residence",
            name = "Residence Certificate",
            hindiName = "निवास प्रमाण पत्र",
            department = "Revenue / Tehsil Office",
            counter = "Counter 3",
            checklist = listOf(
                "Aadhaar Card",
                "Electricity bill or Ration Card"
            ),
            questions = listOf(
                CivicQuestion("village", "Village / Address", "Apna vartaman pata ya gaon batayein.", "Rampur Sadar", "e.g. Rampur"),
                CivicQuestion("yearsOfStay", "Years at Address", "Aap yahan kitne saal se reh rahe hain?", "15 years", "e.g. 15 years"),
                CivicQuestion("purpose", "Purpose", "Niwas praman patra kis kaam ke liye chahiye?", "Govt Form", "e.g. Govt Exam")
            )
        ),
        CivicService(
            id = "ration",
            name = "Ration Card",
            hindiName = "राशन कार्ड",
            department = "Food & Civil Supplies",
            counter = "Counter 5",
            checklist = listOf(
                "Head of family Aadhaar Card",
                "Bank passbook copy"
            ),
            questions = listOf(
                CivicQuestion("village", "Fair Price Shop / Village", "Apne gaon aur ration dukaan ka naam batayein.", "Rampur Kot", "e.g. Rampur Kot"),
                CivicQuestion("familyMembers", "Family Members", "Parivaar mein kul kitne sadasya hain?", "5 members", "e.g. 5"),
                CivicQuestion("purpose", "Request Type", "Naya card banwana hai ya naam jodna hai?", "New Ration Card", "e.g. New Card")
            )
        )
    )

    fun detectService(spoken: String): CivicService {
        val t = spoken.lowercase()
        return when {
            "income" in t || "aay" in t || "salary" in t || "scholarship" in t -> services[0]
            "birth" in t || "janm" in t -> services[1]
            "death" in t || "mrityu" in t -> services[2]
            "residence" in t || "niwas" in t || "domicile" in t -> services[3]
            "ration" in t || "rashan" in t -> services[4]
            else -> services[0]
        }
    }
}

class JanSaarthiApiClient(
    var baseUrl: String = "http://10.0.2.2:3000"
) {
    private val localFallbackRecords = mutableMapOf<String, ApplicationRecord>()

    private fun parseRecord(obj: JSONObject): ApplicationRecord {
        val fieldsObj = obj.optJSONObject("fields") ?: JSONObject()
        val fieldsMap = mutableMapOf<String, String>()
        val keys = fieldsObj.keys()
        while (keys.hasNext()) {
            val k = keys.next()
            fieldsMap[k] = fieldsObj.optString(k, "")
        }
        return ApplicationRecord(
            key = obj.optString("key"),
            token = obj.optString("token"),
            repCode = obj.optString("repCode"),
            applicantName = obj.optString("applicantName"),
            maskedAadhaar = obj.optString("maskedAadhaar"),
            dob = obj.optString("dob"),
            serviceName = obj.optString("serviceName"),
            department = obj.optString("department"),
            counter = obj.optString("counter"),
            status = obj.optString("status"),
            requestKind = obj.optString("requestKind", "NEW"),
            verificationMethod = obj.optString("verificationMethod", "Aadhaar OTP"),
            fields = fieldsMap
        )
    }

    private suspend fun requestJson(path: String, method: String, body: JSONObject? = null): Pair<Int, JSONObject> =
        withContext(Dispatchers.IO) {
            val url = URL("${baseUrl.trimEnd('/')}$path")
            val conn = (url.openConnection() as HttpURLConnection).apply {
                requestMethod = method
                connectTimeout = 3500
                readTimeout = 4500
                setRequestProperty("Content-Type", "application/json")
                if (body != null) {
                    doOutput = true
                }
            }
            if (body != null) {
                OutputStreamWriter(conn.outputStream).use { it.write(body.toString()) }
            }
            val code = conn.responseCode
            val stream = if (code in 200..299) conn.inputStream else conn.errorStream
            val text = stream?.let { BufferedReader(InputStreamReader(it)).readText() } ?: "{}"
            conn.disconnect()
            code to JSONObject(text)
        }

    suspend fun checkHealth(): Boolean = try {
        val (code, obj) = requestJson("/api/health", "GET")
        code == 200 && obj.optBoolean("ok", false)
    } catch (_: Exception) {
        false
    }

    suspend fun acquireLock(aadhaar: String, service: CivicService, holder: String = "Android Citizen App"): LockCheckResult {
        val clean = aadhaar.filter { it.isDigit() }
        return try {
            val payload = JSONObject()
                .put("aadhaar", clean)
                .put("serviceId", service.id)
                .put("holder", holder)
            val (code, json) = requestJson("/api/lock/acquire", "POST", payload)
            if (code == 409) {
                val lockHolder = json.optJSONObject("lock")?.optString("holder", "Another Counter") ?: "Another Counter"
                LockCheckResult.Conflict(lockHolder)
            } else {
                val profile = json.optJSONObject("profile") ?: JSONObject()
                val existingObj = json.optJSONObject("existingRecord")
                LockCheckResult.Ready(
                    key = json.optString("key"),
                    applicantName = profile.optString("name", "Citizen Applicant"),
                    dob = profile.optString("dob", "1980-01-01"),
                    hasLinkedPhone = profile.optBoolean("hasLinkedPhone", true),
                    existingRecord = existingObj?.let(::parseRecord),
                    serverSynced = true
                )
            }
        } catch (_: Exception) {
            val key = "${clean}_${service.id}"
            val (name, dob, linked) = when (clean) {
                "123456789012" -> Triple("Ramesh Kumar", "1961-04-12", true)
                "987654321098" -> Triple("Kamla Devi", "1958-08-20", false)
                "555566667777" -> Triple("Suresh Yadav", "1984-01-09", true)
                else -> Triple("Citizen Applicant", "1980-01-01", true)
            }
            LockCheckResult.Ready(
                key = key,
                applicantName = name,
                dob = dob,
                hasLinkedPhone = linked,
                existingRecord = localFallbackRecords[key],
                serverSynced = false
            )
        }
    }

    suspend fun submitApplication(
        aadhaar: String,
        service: CivicService,
        applicantName: String,
        dob: String,
        verificationMethod: String,
        requestKind: String,
        fields: Map<String, String>
    ): Pair<ApplicationRecord, Boolean> {
        val clean = aadhaar.filter { it.isDigit() }
        return try {
            val fieldsJson = JSONObject()
            fields.forEach { (k, v) -> fieldsJson.put(k, v) }
            val payload = JSONObject()
                .put("aadhaar", clean)
                .put("serviceId", service.id)
                .put("serviceName", service.name)
                .put("department", service.department)
                .put("counter", service.counter)
                .put("applicantName", applicantName)
                .put("dob", dob)
                .put("verificationMethod", verificationMethod)
                .put("requestKind", requestKind)
                .put("status", "SUBMITTED")
                .put("fields", fieldsJson)
                .put("actorLabel", "Android Citizen App")

            val (code, json) = requestJson("/api/applications", "POST", payload)
            if (code in 200..299 && json.has("record")) {
                parseRecord(json.getJSONObject("record")) to true
            } else {
                throw IllegalStateException("Server returned $code")
            }
        } catch (_: Exception) {
            val key = "${clean}_${service.id}"
            val token = ((100000..999999).random()).toString()
            val record = ApplicationRecord(
                key = key,
                token = token,
                repCode = "REP-${(1000..9999).random()}",
                applicantName = applicantName,
                maskedAadhaar = "XXXX-XXXX-${clean.takeLast(4)}",
                dob = dob,
                serviceName = service.name,
                department = service.department,
                counter = service.counter,
                status = "SUBMITTED",
                requestKind = requestKind,
                verificationMethod = verificationMethod,
                fields = fields
            )
            localFallbackRecords[key] = record
            record to false
        }
    }
}
