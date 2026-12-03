#include "Contract.h"
#include "ConnectionProtocol.h"
#include "GoldInventory.h"
#include "HttpTransport.h"
#include "NativePolicy.h"
#include "PcvCompanionPolicy.h"

#include <RE/Skyrim.h>
#include <RE/B/BSInputDeviceManager.h>
#include <RE/B/ButtonEvent.h>
#include <RE/I/InputEvent.h>
#include <RE/U/UI.h>
#include <SKSE/API.h>
#include <SKSE/InputMap.h>
#include <SKSE/Interfaces.h>
#include <SKSE/Logger.h>
#include <SKSE/SKSE.h>

#include <Windows.h>
#include <bcrypt.h>
#include <objbase.h>
#include <wincred.h>

#ifdef GetObject
#undef GetObject
#endif

#include "PrismaUI_API.h"

#include <algorithm>
#include <array>
#include <atomic>
#include <chrono>
#include <cstddef>
#include <cstdint>
#include <functional>
#include <iterator>
#include <limits>
#include <memory>
#include <optional>
#include <span>
#include <stdexcept>
#include <string>
#include <string_view>
#include <unordered_map>
#include <unordered_set>
#include <utility>
#include <vector>
#include <cstring>
#include <filesystem>

#include <spdlog/sinks/rotating_file_sink.h>
#include <spdlog/spdlog.h>

using namespace REL::literals;

namespace
{
	constexpr std::string_view kPluginName = "WorldOfDramaLlama";
	constexpr std::string_view kViewPath = "WorldOfDramaLlama/index.html";
	constexpr std::string_view kPapyrusClass = "WorldOfDramaLlamaNative";
	constexpr std::size_t kMaxInitializeCallbackBytes = 1024;
	std::shared_ptr<spdlog::logger> gNativeLogger;

	void InitializeNativeLogger() noexcept
	{
		try {
			const auto logDirectory = SKSE::log::log_directory();
			if (!logDirectory) return;
			std::filesystem::create_directories(*logDirectory);
			gNativeLogger = spdlog::rotating_logger_mt("WorldOfDramaLlama.native",
				(*logDirectory / "WorldOfDramaLlama.log").string(), 1024 * 1024, 3);
			gNativeLogger->set_level(spdlog::level::info);
			gNativeLogger->set_pattern("%Y-%m-%d %H:%M:%S [%l] %v");
			gNativeLogger->flush_on(spdlog::level::info);
		} catch (...) {
			gNativeLogger.reset();
		}
	}

	void LogEvent(std::string_view stage, std::string_view result) noexcept
	{
		try {
			if (gNativeLogger) gNativeLogger->info("stage={} result={}", stage, result);
		} catch (...) {
		}
	}

	const char* HttpOutcomeName(dql::http::Outcome outcome) noexcept
	{
		switch (outcome) {
		case dql::http::Outcome::completed: return "completed";
		case dql::http::Outcome::unknown: return "unknown";
		case dql::http::Outcome::rejected: return "rejected";
		}
		return "invalid";
	}

	const char* HttpErrorName(dql::http::ErrorCode error) noexcept
	{
		switch (error) {
		case dql::http::ErrorCode::none: return "none";
		case dql::http::ErrorCode::invalidRequest: return "invalid_request";
		case dql::http::ErrorCode::invalidBaseUrl: return "invalid_base_url";
		case dql::http::ErrorCode::invalidBearer: return "invalid_bearer";
		case dql::http::ErrorCode::queueFull: return "queue_full";
		case dql::http::ErrorCode::shuttingDown: return "shutting_down";
		case dql::http::ErrorCode::timeout: return "timeout";
		case dql::http::ErrorCode::cancelled: return "cancelled";
		case dql::http::ErrorCode::requestTooLarge: return "request_too_large";
		case dql::http::ErrorCode::responseTooLarge: return "response_too_large";
		case dql::http::ErrorCode::transportFailure: return "transport_failure";
		}
		return "invalid";
	}

	void LogHttpResult(std::string_view stage, std::string_view operation, std::string_view requestId,
		const dql::http::HttpResult& result, std::string_view serverError = "none") noexcept
	{
		try {
			if (gNativeLogger) gNativeLogger->info("{}", dql::policy::FormatHttpResultLogLine(stage, operation, requestId,
				HttpOutcomeName(result.outcome), result.statusCode, HttpErrorName(result.errorCode), serverError));
		} catch (...) {
		}
	}

	std::string_view SafeErrorCode(std::string_view code) noexcept
	{
		return dql::policy::SafeServerErrorCode(code);
	}

	bool IsBootstrapData(const dql::contract::Envelope& request, const dql::contract::Json& response)
	{
		if (request.operation != "bootstrap" || !response.is_object() ||
			!response.contains("ok") || !response["ok"].is_boolean() || !response["ok"].get<bool>() ||
			!response.contains("data") || !response["data"].is_object()) {
			return false;
		}
		return dql::contract::ValidateBootstrapData(response["data"]);
	}

	std::string NewUuid()
	{
		GUID guid{};
		if (FAILED(CoCreateGuid(&guid))) {
			return {};
		}
		wchar_t wide[40]{};
		if (StringFromGUID2(guid, wide, static_cast<int>(std::size(wide))) != 39) {
			return {};
		}
		std::string value;
		value.reserve(36);
		for (int i = 1; i < 37; ++i) {
			auto ch = wide[i];
			if (ch >= L'A' && ch <= L'F') {
				ch = static_cast<wchar_t>(ch - L'A' + L'a');
			}
			value.push_back(static_cast<char>(ch));
		}
		return value;
	}

	std::optional<std::wstring> GetPluginIniPath()
	{
		const auto module = GetModuleHandleW(L"WorldOfDramaLlama.dll");
		if (!module) {
			return std::nullopt;
		}
		std::wstring path(MAX_PATH, L'\0');
		const auto length = GetModuleFileNameW(module, path.data(), static_cast<DWORD>(path.size()));
		if (length == 0 || length >= path.size()) {
			return std::nullopt;
		}
		path.resize(length);
		const auto separator = path.find_last_of(L"\\/");
		if (separator == std::wstring::npos) {
			return std::nullopt;
		}
		path.resize(separator + 1);
		path += L"WorldOfDramaLlama.ini";
		return path;
	}

	struct BridgeConfiguration
	{
		std::wstring serverBase;
		std::wstring pairToken;
	};

	BridgeConfiguration ReadBridgeConfiguration()
	{
		BridgeConfiguration result;
		const auto path = GetPluginIniPath();
		if (!path) return result;

		std::array<wchar_t, 2049> serverBase{};
		const auto baseLength = GetPrivateProfileStringW(L"Server", L"BaseUrl", L"", serverBase.data(),
			static_cast<DWORD>(serverBase.size()), path->c_str());
		if (baseLength < serverBase.size() - 1) {
			result.serverBase.assign(serverBase.data(), baseLength);
		}

		std::array<wchar_t, 513> pairToken{};
		const auto tokenLength = GetPrivateProfileStringW(L"Server", L"PairToken", L"", pairToken.data(),
			static_cast<DWORD>(pairToken.size()), path->c_str());
		if (tokenLength < pairToken.size() - 1) {
			result.pairToken.assign(pairToken.data(), tokenLength);
		}
		SecureZeroMemory(pairToken.data(), pairToken.size() * sizeof(wchar_t));
		return result;
	}

	const char* CommandName(dql::policy::NavigationCommand command)
	{
		using Command = dql::policy::NavigationCommand;
		switch (command) {
		case Command::up: return "up";
		case Command::down: return "down";
		case Command::left: return "left";
		case Command::right: return "right";
		case Command::next: return "next";
		case Command::previous: return "previous";
		case Command::activate: return "activate";
		case Command::back: return "back";
		}
		return "";
	}

	bool IsCanonicalNpcActorKey(std::string_view value) noexcept
	{
		return value.size() > 4 && value.size() <= 128 && value.starts_with("npc:") && value[4] != '0' &&
			std::all_of(value.begin() + 4, value.end(), [](char ch) { return ch >= '0' && ch <= '9'; });
	}

	template <std::size_t N>
	bool CopyFixed(char (&destination)[N], std::string_view value)
	{
		if (value.empty() || value.size() >= N || value.find('\0') != std::string_view::npos) return false;
		std::memcpy(destination, value.data(), value.size());
		destination[value.size()] = '\0';
		return true;
	}

	template <std::size_t N>
	bool CopyFixedAscii(char (&destination)[N], std::wstring_view value)
	{
		if (value.empty() || value.size() >= N) return false;
		for (std::size_t i = 0; i < value.size(); ++i) {
			if (value[i] <= 0 || value[i] > 0x7F) return false;
			destination[i] = static_cast<char>(value[i]);
		}
		destination[value.size()] = '\0';
		return true;
	}

	void WipeString(std::string& value) noexcept
	{
		if (!value.empty()) SecureZeroMemory(value.data(), value.size());
		value.clear();
	}

	void WipeJsonString(dql::contract::Json& value, std::string_view key) noexcept
	{
		if (!value.is_object() || !value.contains(std::string(key)) || !value[std::string(key)].is_string()) return;
		auto& text = value[std::string(key)].get_ref<std::string&>();
		WipeString(text);
	}

	void WipeEnvelopeText(dql::contract::Envelope& request) noexcept
	{
		WipeJsonString(request.payload, "text");
	}

	class StringWiper final
	{
	public:
		explicit StringWiper(std::string& value) : value_(value) {}
		~StringWiper() { WipeString(value_); }
		StringWiper(const StringWiper&) = delete;
		StringWiper& operator=(const StringWiper&) = delete;

	private:
		std::string& value_;
	};

	bool Sha256(const UCHAR* value, ULONG valueLength, std::array<UCHAR, 32>& digest)
	{
		BCRYPT_ALG_HANDLE algorithm{};
		BCRYPT_HASH_HANDLE hash{};
		ULONG objectLength{};
		ULONG returned{};
		std::vector<UCHAR> hashObject;
		bool success = false;
		if (!BCRYPT_SUCCESS(BCryptOpenAlgorithmProvider(&algorithm, BCRYPT_SHA256_ALGORITHM, nullptr, 0))) return false;
		if (!BCRYPT_SUCCESS(BCryptGetProperty(algorithm, BCRYPT_OBJECT_LENGTH,
			reinterpret_cast<PUCHAR>(&objectLength), sizeof(objectLength), &returned, 0)) || objectLength == 0) {
			BCryptCloseAlgorithmProvider(algorithm, 0);
			return false;
		}
		hashObject.resize(objectLength);
		if (!BCRYPT_SUCCESS(BCryptCreateHash(algorithm, &hash, hashObject.data(), objectLength, nullptr, 0, 0))) {
			if (!hashObject.empty()) SecureZeroMemory(hashObject.data(), hashObject.size());
			BCryptCloseAlgorithmProvider(algorithm, 0);
			return false;
		}
		if (BCRYPT_SUCCESS(BCryptHashData(hash, const_cast<PUCHAR>(value), valueLength, 0)) &&
			BCRYPT_SUCCESS(BCryptFinishHash(hash, digest.data(), static_cast<ULONG>(digest.size()), 0))) {
			success = true;
		}
		BCryptDestroyHash(hash);
		BCryptCloseAlgorithmProvider(algorithm, 0);
		if (!hashObject.empty()) SecureZeroMemory(hashObject.data(), hashObject.size());
		return success;
	}

	std::string LowerHex(std::span<const UCHAR> bytes)
	{
		constexpr char digits[] = "0123456789abcdef";
		std::string result;
		result.reserve(bytes.size() * 2);
		for (const auto byte : bytes) {
			result.push_back(digits[byte >> 4]);
			result.push_back(digits[byte & 0x0F]);
		}
		return result;
	}

	std::optional<std::wstring> PairingCredentialTarget(std::wstring_view canonicalEndpoint)
	{
		if (canonicalEndpoint.empty() || canonicalEndpoint.size() > std::numeric_limits<ULONG>::max() / sizeof(wchar_t)) return std::nullopt;
		std::array<UCHAR, 32> digest{};
		const auto byteLength = static_cast<ULONG>(canonicalEndpoint.size() * sizeof(wchar_t));
		if (!Sha256(reinterpret_cast<const UCHAR*>(canonicalEndpoint.data()), byteLength, digest)) return std::nullopt;
		const auto hex = LowerHex(digest);
		std::wstring target = L"WorldOfDramaLlama/QuestionableDecisions/";
		target.append(hex.begin(), hex.end());
		SecureZeroMemory(digest.data(), digest.size());
		return target;
	}

	enum class CredentialReadState
	{
		missing,
		found,
		invalid,
		failed
	};

	struct CredentialReadResult
	{
		CredentialReadState state{ CredentialReadState::failed };
		std::string token;
	};

	CredentialReadResult ReadPairingCredential(std::wstring_view target)
	{
		const std::wstring targetName(target);
		PCREDENTIALW credential{};
		if (!CredReadW(targetName.c_str(), CRED_TYPE_GENERIC, 0, &credential)) {
			return { GetLastError() == ERROR_NOT_FOUND ? CredentialReadState::missing : CredentialReadState::failed, {} };
		}
		CredentialReadResult result{ CredentialReadState::invalid, {} };
		if (credential && credential->CredentialBlob && credential->CredentialBlobSize > 0 &&
			credential->CredentialBlobSize <= 2560) {
			result.token.assign(reinterpret_cast<const char*>(credential->CredentialBlob), credential->CredentialBlobSize);
			result.state = dql::companion::IsValidPairingToken(result.token) ?
				CredentialReadState::found : CredentialReadState::invalid;
		}
		if (credential && credential->CredentialBlob && credential->CredentialBlobSize > 0) {
			SecureZeroMemory(credential->CredentialBlob, credential->CredentialBlobSize);
		}
		if (credential) CredFree(credential);
		if (result.state != CredentialReadState::found) WipeString(result.token);
		return result;
	}

	bool WritePairingCredential(std::wstring_view target, std::string_view token)
	{
		if (!dql::companion::IsValidPairingToken(token) || token.size() > MAXDWORD) return false;
		const std::wstring targetName(target);
		constexpr wchar_t userName[] = L"WorldOfDramaLlama";
		CREDENTIALW credential{};
		credential.Type = CRED_TYPE_GENERIC;
		credential.TargetName = const_cast<LPWSTR>(targetName.c_str());
		credential.CredentialBlobSize = static_cast<DWORD>(token.size());
		credential.CredentialBlob = reinterpret_cast<LPBYTE>(const_cast<char*>(token.data()));
		credential.Persist = CRED_PERSIST_LOCAL_MACHINE;
		credential.UserName = const_cast<LPWSTR>(userName);
		return CredWriteW(&credential, 0) != FALSE;
	}

	std::optional<std::string> GeneratePairingToken()
	{
		constexpr std::string_view alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
		std::array<UCHAR, 32> random{};
		if (!BCRYPT_SUCCESS(BCryptGenRandom(nullptr, random.data(), static_cast<ULONG>(random.size()),
			BCRYPT_USE_SYSTEM_PREFERRED_RNG))) return std::nullopt;
		std::string token = "qd1_";
		token.reserve(47);
		std::uint32_t bitsValue{};
		unsigned bitsAvailable{};
		for (const auto byte : random) {
			bitsValue = (bitsValue << 8) | byte;
			bitsAvailable += 8;
			while (bitsAvailable >= 6) {
				bitsAvailable -= 6;
				token.push_back(alphabet[(bitsValue >> bitsAvailable) & 0x3F]);
			}
		}
		if (bitsAvailable != 0) token.push_back(alphabet[(bitsValue << (6 - bitsAvailable)) & 0x3F]);
		SecureZeroMemory(random.data(), random.size());
		if (!dql::companion::IsValidPairingToken(token)) {
			WipeString(token);
			return std::nullopt;
		}
		return token;
	}

	std::optional<std::string> PairingTokenHash(std::string_view token)
	{
		if (!dql::companion::IsValidPairingToken(token) || token.size() > std::numeric_limits<ULONG>::max()) return std::nullopt;
		std::array<UCHAR, 32> digest{};
		if (!Sha256(reinterpret_cast<const UCHAR*>(token.data()), static_cast<ULONG>(token.size()), digest)) return std::nullopt;
		auto result = LowerHex(digest);
		SecureZeroMemory(digest.data(), digest.size());
		return result;
	}

	bool ResolvePairingToken(std::wstring_view canonicalEndpoint, std::string_view configuredToken,
		std::string& token)
	{
		if (dql::companion::IsValidPairingToken(configuredToken)) {
			token.assign(configuredToken);
			return true;
		}
		const auto target = PairingCredentialTarget(canonicalEndpoint);
		if (!target) return false;
		auto stored = ReadPairingCredential(*target);
		if (stored.state == CredentialReadState::found) {
			token = std::move(stored.token);
			return true;
		}
		if (stored.state != CredentialReadState::missing) return false;

		auto generated = GeneratePairingToken();
		if (!generated) return false;
		StringWiper wipeGenerated(*generated);
		const auto separator = target->find_last_of(L'/');
		if (separator == std::wstring::npos) return false;
		const auto mutexName = L"Local\\DQL.Connection." + target->substr(separator + 1);
		HANDLE mutex = CreateMutexW(nullptr, FALSE, mutexName.c_str());
		if (!mutex) return false;
		const auto waitResult = WaitForSingleObject(mutex, 5000);
		if (waitResult != WAIT_OBJECT_0 && waitResult != WAIT_ABANDONED) {
			CloseHandle(mutex);
			return false;
		}
		stored = ReadPairingCredential(*target);
		bool success = false;
		if (stored.state == CredentialReadState::found) {
			token = std::move(stored.token);
			success = true;
		} else if (stored.state == CredentialReadState::missing && WritePairingCredential(*target, *generated)) {
			token = std::move(*generated);
			success = true;
		}
		ReleaseMutex(mutex);
		CloseHandle(mutex);
		return success;
	}

	class EnvelopeTextWiper final
	{
	public:
		explicit EnvelopeTextWiper(dql::contract::Envelope& request) : request_(request) {}
		~EnvelopeTextWiper() { WipeEnvelopeText(request_); }
		EnvelopeTextWiper(const EnvelopeTextWiper&) = delete;
		EnvelopeTextWiper& operator=(const EnvelopeTextWiper&) = delete;

	private:
		dql::contract::Envelope& request_;
	};

	class ActorArrayCallback final : public RE::BSScript::IStackCallbackFunctor
	{
	public:
		using Completion = std::function<void(RE::BSScript::Variable)>;

		explicit ActorArrayCallback(Completion completion) : _completion(std::move(completion)) {}

		void operator()(RE::BSScript::Variable result) override
		{
			if (_completion) _completion(std::move(result));
		}

		void SetObject(const RE::BSTSmartPointer<RE::BSScript::Object>&) override {}

	private:
		Completion _completion;
	};

	class StockIniLease final
	{
	public:
		StockIniLease() = default;
		StockIniLease(HANDLE handle, std::string contents) : handle_(handle), contents_(std::move(contents)) {}
		~StockIniLease() { Reset(); }
		StockIniLease(const StockIniLease&) = delete;
		StockIniLease& operator=(const StockIniLease&) = delete;
		StockIniLease(StockIniLease&& other) noexcept :
			handle_(std::exchange(other.handle_, INVALID_HANDLE_VALUE)), contents_(std::move(other.contents_)) {}
		StockIniLease& operator=(StockIniLease&& other) noexcept
		{
			if (this != &other) {
				Reset();
				handle_ = std::exchange(other.handle_, INVALID_HANDLE_VALUE);
				contents_ = std::move(other.contents_);
			}
			return *this;
		}
		[[nodiscard]] std::string_view contents() const noexcept { return contents_; }
		[[nodiscard]] explicit operator bool() const noexcept { return handle_ != INVALID_HANDLE_VALUE; }

	private:
		void Reset() noexcept
		{
			if (handle_ != INVALID_HANDLE_VALUE) CloseHandle(std::exchange(handle_, INVALID_HANDLE_VALUE));
			if (!contents_.empty()) SecureZeroMemory(contents_.data(), contents_.size());
			contents_.clear();
		}

		HANDLE handle_{ INVALID_HANDLE_VALUE };
		std::string contents_;
	};

	std::optional<std::wstring> GetCurrentDirectorySnapshot()
	{
		std::array<wchar_t, 32768> current{};
		const auto length = GetCurrentDirectoryW(static_cast<DWORD>(current.size()), current.data());
		if (length == 0 || length >= current.size()) return std::nullopt;
		return std::wstring(current.data(), length);
	}

	std::optional<std::wstring> GetStockIniPath(std::wstring_view currentDirectory)
	{
		if (currentDirectory.empty()) return std::nullopt;
		std::wstring path(currentDirectory);
		if (path.back() != L'\\' && path.back() != L'/') path.push_back(L'\\');
		path += L"Data\\SKSE\\Plugins\\AIAgent.ini";
		return path;
	}

	std::optional<StockIniLease> OpenStockIniReadOnly(std::wstring_view path)
	{
		const std::wstring ownedPath(path);
		const HANDLE file = CreateFileW(ownedPath.c_str(), GENERIC_READ, FILE_SHARE_READ, nullptr, OPEN_EXISTING,
			FILE_ATTRIBUTE_NORMAL | FILE_FLAG_SEQUENTIAL_SCAN, nullptr);
		if (file == INVALID_HANDLE_VALUE) return std::nullopt;
		LARGE_INTEGER size{};
		if (!GetFileSizeEx(file, &size) || size.QuadPart < 0 || size.QuadPart > 16 * 1024) {
			CloseHandle(file);
			return std::nullopt;
		}
		std::string contents(static_cast<std::size_t>(size.QuadPart), '\0');
		std::size_t offset = 0;
		while (offset < contents.size()) {
			DWORD received{};
			const auto remaining = static_cast<DWORD>(std::min<std::size_t>(contents.size() - offset, MAXDWORD));
			if (!ReadFile(file, contents.data() + offset, remaining, &received, nullptr) || received == 0) {
				SecureZeroMemory(contents.data(), contents.size());
				CloseHandle(file);
				return std::nullopt;
			}
			offset += received;
		}
		return StockIniLease(file, std::move(contents));
	}

	class NativeShell final : public RE::BSTEventSink<RE::InputEvent*>
	{
	public:
		void OnPostLoad()
		{
			LoadOpenKey();
			LoadBridgeConfiguration();
			CaptureStockIniAtStartup();
			LogEvent("configuration", serverBase_.empty() ? "server_missing" : "server_present");
			LogEvent("configuration", pairToken_.empty() ? "pairing_token_missing" : "pairing_token_present");
			LogEvent("configuration", stockIniCaptured_ ? "stock_ini_captured" :
				stockIniMissingAtStartup_ ? "stock_ini_missing" :
				stockIniPresentAtStartup_ ? "stock_ini_unavailable" : "stock_ini_unknown");
			std::wstring endpointKey;
			std::wstring trustedHttpBase;
			LogEvent("configuration", ConnectionDestination(endpointKey, trustedHttpBase) ?
				"destination_available" : "destination_unavailable");
			if (!prisma_) {
				prisma_ = static_cast<PRISMA_UI_API::IVPrismaUI1*>(PRISMA_UI_API::RequestPluginAPI());
			}
			LogEvent("prisma_api", prisma_ ? "available" : "unavailable");
			if (prisma_ && !inputRegistered_) {
				if (auto* input = RE::BSInputDeviceManager::GetSingleton()) {
					input->AddEventSink(this);
					inputRegistered_ = true;
				}
			}
			LogEvent("input_setup", inputRegistered_ ? "registered" : "unavailable");
		}

		void OnPreLoadGame()
		{
			AdvanceGeneration();
			ClearInventorySnapshot();
			ClearManagedRoster();
			DestroyView();
		}

		void OnNewGame()
		{
			AdvanceGeneration();
			ClearInventorySnapshot();
			ClearManagedRoster();
			DestroyView();
		}

		void OnRevert()
		{
			AdvanceGeneration();
			ClearInventorySnapshot();
			ClearManagedRoster();
			DestroyView();
		}

		bool SetOpenKey(std::int32_t keyCode)
		{
			const bool supported = keyCode == -1 || (keyCode >= 0 && keyCode < SKSE::InputMap::kMacro_NumKeyboardKeys) ||
				(keyCode >= SKSE::InputMap::kMacro_GamepadOffset && keyCode < SKSE::InputMap::kMaxMacros);
			if (!supported) {
				return false;
			}
			openKeyCode_.store(keyCode, std::memory_order_relaxed);
			if (const auto* tasks = SKSE::GetTaskInterface()) {
				tasks->AddTask([keyCode] { PersistOpenKey(keyCode); });
			}
			return true;
		}

		void ToggleView()
		{
			if (IsOwnViewFocused()) {
				CloseView();
				return;
			}
			OpenView();
		}

		RE::BSEventNotifyControl ProcessEvent(RE::InputEvent* const* events, RE::BSTEventSource<RE::InputEvent*>*) override
		{
			if (!events || !*events || !prisma_) {
				return RE::BSEventNotifyControl::kContinue;
			}

			const bool ownFocused = IsOwnViewFocused();
			for (auto* event = *events; event; event = event->next) {
				if (event->GetEventType() != RE::INPUT_EVENT_TYPE::kButton) {
					continue;
				}
				const auto* button = event->AsButtonEvent();
				if (!button || !button->IsDown()) {
					continue;
				}
				dql::policy::InputSource source;
				switch (event->GetDevice()) {
				case RE::INPUT_DEVICE::kKeyboard: source = dql::policy::InputSource::keyboard; break;
				case RE::INPUT_DEVICE::kMouse: source = dql::policy::InputSource::mouse; break;
				case RE::INPUT_DEVICE::kGamepad: source = dql::policy::InputSource::gamepad; break;
				default: continue;
				}
				const auto inputCode = source == dql::policy::InputSource::gamepad ?
					SKSE::InputMap::GamepadMaskToKeycode(button->GetIDCode()) : button->GetIDCode();
				const auto normalized = dql::policy::NormalizeInputMacro(source, inputCode);
				if (!normalized) {
					continue;
				}
				const auto keyCode = *normalized;

				if (ownFocused && source == dql::policy::InputSource::keyboard && keyCode == 1) {
					CloseView();
					return RE::BSEventNotifyControl::kStop;
				}

				const auto assignedKey = openKeyCode_.load(std::memory_order_relaxed);
				if (dql::policy::ShouldToggleOpenHotkey(ownFocused, assignedKey >= 0 && keyCode == assignedKey, source) &&
					!prisma_->HasAnyActiveFocus()) {
					ToggleView();
					return RE::BSEventNotifyControl::kStop;
				}

				if (!ownFocused || source != dql::policy::InputSource::gamepad) {
					continue;
				}
				const auto command = dql::policy::MapGamepadButton(keyCode);
				if (!command) {
					continue;
				}
				if (*command == dql::policy::NavigationCommand::back) {
					CloseView();
				} else {
					SendNavigation(*command);
				}
				return RE::BSEventNotifyControl::kStop;
			}
			return RE::BSEventNotifyControl::kContinue;
		}

	private:
		static void RequestTrampoline(const char* argument)
		{
			if (!argument) {
				return;
			}
			const auto length = strnlen_s(argument, dql::contract::kMaxProfileEnvelopeBytes + 1);
			if (length == 0 || length > dql::contract::kMaxProfileEnvelopeBytes) {
				return;
			}
			auto raw = std::string(argument, length);
			if (!EnqueueMain([raw = std::move(raw)]() mutable { Instance().HandleRequest(std::move(raw)); })) {
				LogEvent("request_schedule", "main_queue_unavailable");
			}
		}

		static void DomReady(PrismaView view)
		{
			if (!EnqueueMain([view] { Instance().OnDomReady(view); })) {
				LogEvent("dom_ready", "main_queue_unavailable");
			}
		}

		template <class Task>
		static bool EnqueueMain(Task&& task)
		{
			if (const auto* tasks = SKSE::GetTaskInterface()) {
				tasks->AddTask(std::forward<Task>(task));
				return true;
			}
			return false;
		}

		static NativeShell& Instance()
		{
			// SKSE plugins are process-lifetime here; avoid joining the HTTP worker from static destruction under loader lock.
			static NativeShell* shell = new NativeShell();
			return *shell;
		}

		bool IsOwnViewValid() const
		{
			return prisma_ && view_ != 0 && prisma_->IsValid(view_);
		}

		bool IsOwnViewFocused() const
		{
			return IsOwnViewValid() && !prisma_->IsHidden(view_) && prisma_->HasFocus(view_);
		}

		void AdvanceGeneration()
		{
			if (!viewToken_.empty()) {
				transport_.CancelView(viewToken_, std::to_string(generation_), true);
			}
			if (generation_ == std::numeric_limits<std::uint64_t>::max()) {
				generation_ = 1;
			} else {
				++generation_;
			}
			viewToken_.clear();
			ClearServerAccess();
			ClearConnectionClaim();
		}

		void ClearScopeToken()
		{
			if (!scopeToken_.empty()) SecureZeroMemory(scopeToken_.data(), scopeToken_.size());
			scopeToken_.clear();
		}

		void ClearCompanionOperations()
		{
			for (auto& [_, operation] : companionOperations_) {
				WipeString(operation.viewToken);
				WipeString(operation.nativeGeneration);
				WipeString(operation.serverContext);
			}
			companionOperations_.clear();
		}

		void SetSendIdentity(std::string_view scopeToken)
		{
			if (scopeToken.empty()) return;
			if (!scopeToken_.empty() && scopeToken_ != scopeToken) {
				ClearCompanionOperations();
			}
			if (scopeToken_ != scopeToken) {
				ClearScopeToken();
				scopeToken_.assign(scopeToken);
			}
		}

		void ClearServerAccess()
		{
			serverContext_.clear();
			serverAuthenticated_ = false;
			serverAccessPcv_ = false;
			serverAccessInspector_ = false;
			serverAccessCompose_ = false;
			serverAccessAuthorDetail_ = false;
			serverAccessBrainwash_ = false;
			serverCapabilityPcv_ = false;
			serverCapabilityMp_ = false;
			serverCapabilitySas_ = false;
			serverCapabilityCorrespondence_ = false;
			serverCapabilityBrainwash_ = false;
		}

		void LoadBridgeConfiguration()
		{
			auto config = ReadBridgeConfiguration();
			const bool pairChanged = config.serverBase != serverBase_ || config.pairToken != pairToken_;
			if (pairChanged) {
				ClearConnectionClaim();
				pairIdentity_ = pairIdentity_ == std::numeric_limits<std::uint64_t>::max() ? 1 : pairIdentity_ + 1;
				ClearServerAccess();
			}
			if (!serverBase_.empty()) SecureZeroMemory(serverBase_.data(), serverBase_.size() * sizeof(wchar_t));
			if (!pairToken_.empty()) SecureZeroMemory(pairToken_.data(), pairToken_.size() * sizeof(wchar_t));
			serverBase_ = std::move(config.serverBase);
			pairToken_ = std::move(config.pairToken);
		}

		void CaptureStockIniAtStartup()
		{
			stockIniCaptured_ = false;
			stockIniMissingAtStartup_ = false;
			stockIniPresentAtStartup_ = false;
			serverBaseFromStockIni_ = false;
			serverBaseFromDiscovery_ = false;
			stockIniSnapshot_.clear();
			stockIniPath_.clear();
			stockIniCwd_.clear();
			const auto cwd = GetCurrentDirectorySnapshot();
			const auto path = cwd ? GetStockIniPath(*cwd) : std::nullopt;
			if (!cwd || !path) return;
			stockIniCwd_ = *cwd;
			stockIniPath_ = *path;
			const auto attributes = GetFileAttributesW(path->c_str());
			if (attributes == INVALID_FILE_ATTRIBUTES) {
				const DWORD error = GetLastError();
				stockIniMissingAtStartup_ = error == ERROR_FILE_NOT_FOUND || error == ERROR_PATH_NOT_FOUND;
			} else {
				stockIniPresentAtStartup_ = true;
				const auto ini = OpenStockIniReadOnly(*path);
				if (!ini) return;
				stockIniSnapshot_.assign(ini->contents());
				stockIniCaptured_ = true;
				if (serverBase_.empty()) {
					if (const auto derived = dql::companion::DeriveStockServerBase(stockIniSnapshot_)) {
						serverBase_.assign(derived->begin(), derived->end());
						serverBaseFromStockIni_ = true;
					}
				}
			}
			if (stockIniMissingAtStartup_ && serverBase_.empty()) {
				if (const auto discovered = dql::http::DiscoverChimServerBase()) {
					serverBase_ = *discovered;
				} else {
					serverBase_ = L"http://127.0.0.1:8081/HerikaServer";
				}
				serverBaseFromDiscovery_ = true;
			}
			LoadStoredPairingToken();
		}

		bool StockDestinationMatches() const
		{
			if (!stockIniCaptured_ || stockIniSnapshot_.empty()) return false;
			const auto cwd = GetCurrentDirectorySnapshot();
			if (!cwd || *cwd != stockIniCwd_) return false;
			const auto path = GetStockIniPath(*cwd);
			if (!path || *path != stockIniPath_) return false;
			const auto ini = OpenStockIniReadOnly(*path);
			if (!ini) return false;
			char facadeBase[2049]{};
			if (!CopyFixedAscii(facadeBase, serverBase_)) return false;
			const auto length = strnlen_s(facadeBase, sizeof(facadeBase));
			return length < sizeof(facadeBase) && dql::companion::CanUseStockDestination(
				stockIniSnapshot_, ini->contents(), std::string_view(facadeBase, length));
		}

		bool StockIniStillMissing() const
		{
			if (!stockIniMissingAtStartup_) return false;
			const auto cwd = GetCurrentDirectorySnapshot();
			if (!cwd || *cwd != stockIniCwd_) return false;
			const auto path = GetStockIniPath(*cwd);
			if (!path || *path != stockIniPath_) return false;
			SetLastError(ERROR_SUCCESS);
			const auto attributes = GetFileAttributesW(path->c_str());
			if (attributes != INVALID_FILE_ATTRIBUTES) return false;
			const DWORD error = GetLastError();
			return error == ERROR_FILE_NOT_FOUND || error == ERROR_PATH_NOT_FOUND;
		}

		bool NativeDestinationMatches() const
		{
			if (serverBaseFromDiscovery_) return StockIniStillMissing();
			return stockIniPresentAtStartup_ && StockDestinationMatches();
		}

		bool ConnectionDestination(std::wstring& endpointKey, std::wstring& trustedHttpBase) const
		{
			if (serverBase_.empty()) return false;
			const bool stockDestinationMatches = StockDestinationMatches();
			const bool discoveryDestinationMatches = serverBaseFromDiscovery_ && StockIniStillMissing();
			if ((stockIniPresentAtStartup_ && !stockDestinationMatches) ||
				(serverBaseFromStockIni_ && !stockDestinationMatches) ||
				(serverBaseFromDiscovery_ && !discoveryDestinationMatches)) return false;
			trustedHttpBase = (stockDestinationMatches || discoveryDestinationMatches) ? serverBase_ : std::wstring{};
			const auto canonical = dql::http::CanonicalDestinationKey(serverBase_, trustedHttpBase);
			if (!canonical) return false;
			endpointKey = *canonical;
			return true;
		}

		bool ConfiguredPairingToken(std::string& token) const
		{
			char configured[513]{};
			if (!CopyFixedAscii(configured, pairToken_)) {
				SecureZeroMemory(configured, sizeof(configured));
				return false;
			}
			const auto length = strnlen_s(configured, sizeof(configured));
			if (length >= sizeof(configured) || !dql::companion::IsValidPairingToken(
				std::string_view(configured, length))) {
				SecureZeroMemory(configured, sizeof(configured));
				return false;
			}
			token.assign(configured, length);
			SecureZeroMemory(configured, sizeof(configured));
			return true;
		}

		void SetPairingToken(std::string_view token)
		{
			if (!pairToken_.empty()) SecureZeroMemory(pairToken_.data(), pairToken_.size() * sizeof(wchar_t));
			pairToken_.assign(token.begin(), token.end());
		}

		void LoadStoredPairingToken()
		{
			std::string configured;
			if (ConfiguredPairingToken(configured)) {
				WipeString(configured);
				return;
			}
			std::wstring endpointKey;
			std::wstring trustedHttpBase;
			if (!ConnectionDestination(endpointKey, trustedHttpBase)) return;
			const auto target = PairingCredentialTarget(endpointKey);
			if (!target) return;
			auto stored = ReadPairingCredential(*target);
			if (stored.state == CredentialReadState::found) SetPairingToken(stored.token);
			WipeString(stored.token);
		}

		void ClearConnectionClaim()
		{
			claimId_.clear();
			claimViewToken_.clear();
			claimGeneration_.clear();
			claimEndpointKey_.clear();
		}

		bool IsCurrentConnectionClaim(const dql::contract::Envelope& request, std::string_view claimId,
			std::wstring_view endpointKey) const
		{
			return !claimId_.empty() && claimId_ == claimId && claimViewToken_ == request.viewToken &&
				claimGeneration_ == request.nativeGeneration && claimEndpointKey_ == endpointKey &&
				request.viewToken == viewToken_ && request.nativeGeneration == std::to_string(generation_);
		}

		struct InventorySelection
		{
			std::string formId;
			std::int32_t availableQuantity{};
			std::uint64_t generation{};
		};

		struct ComposeResult
		{
			std::optional<dql::contract::Json> payload;
			std::string errorCode;
			std::string message;
		};

		struct PendingCompanionStage
		{
			dql::contract::Envelope request;
			std::string operationId;
			std::string actorKey;
			std::string actorName;
			std::uint32_t formId{};
			RE::ActorHandle actorHandle;
			dql::companion::ExpectedConfigIds expected;
			bool stageRefusalEligible{};

			~PendingCompanionStage() { WipeEnvelopeText(request); }
		};

		struct CompanionOperation
		{
			std::string operationId;
			std::string state{ "unknown" };
			std::string phase{ "stage_uncertain" };
			std::string actorKey;
			std::optional<dql::companion::TargetIdentity> target;
			dql::companion::ExpectedConfigIds expected;
			RE::ActorHandle actorHandle;
			std::string viewToken;
			std::string nativeGeneration;
			std::string serverContext;
			std::int64_t expiresAt{};
			bool stageHttpSubmitted{};
			bool papyrusInvocationStarted{};
			std::uint64_t sequence{};
			bool stageRefusalEligible{};
			bool stagePreparedOrTerminalObserved{};
		};

		enum class CompanionHttpKind
		{
			stage,
			status,
			cancel
		};

		struct CompanionHttpContext
		{
			CompanionHttpKind kind{};
			dql::contract::Envelope uiRequest;
			dql::contract::Envelope serverRequest;
			std::string operationId;
			std::uint64_t operationSequence{};
			bool stageRefusalEligible{};
		};

		struct ConnectionHttpContext
		{
			dql::contract::Envelope uiRequest;
			dql::connection::Action action{};
			std::string claimId;
			std::wstring endpointKey;
		};

		struct ConnectionFlightGuard
		{
			explicit ConnectionFlightGuard(std::atomic<bool>& inFlight) : inFlight_(inFlight) {}
			~ConnectionFlightGuard() { inFlight_.store(false, std::memory_order_release); }
			ConnectionFlightGuard(const ConnectionFlightGuard&) = delete;
			ConnectionFlightGuard& operator=(const ConnectionFlightGuard&) = delete;

		private:
			std::atomic<bool>& inFlight_;
		};

		void ClearInventorySnapshot()
		{
			inventorySelections_.clear();
			inventoryRevision_.clear();
		}

		void ClearManagedRoster()
		{
			pendingRosterRequest_.reset();
			pendingRosterPayload_ = dql::contract::Json::object();
			managedRoster_.clear();
			managedActorKeys_.clear();
			managedActorLabels_.clear();
			managedRosterNames_.clear();
			nativeRosterRevision_.clear();
			managedRosterLimited_ = false;
			managedRosterReady_ = false;
		}

		void BeginManagedRoster(const dql::contract::Envelope& request)
		{
			if (!request.payload.is_object() || !request.payload.empty()) {
				RespondError(request, "invalid_request", "The roster request has an invalid payload.");
				return;
			}
			if (pendingRosterRequest_) {
				RespondError(request, "busy", "A managed NPC roster read is already in progress.");
				return;
			}
			ClearManagedRoster();
			auto* vm = RE::SkyrimVM::GetSingleton();
			if (!vm || !vm->impl) {
				LogEvent("stock_roster", "papyrus_unavailable");
				RespondError(request, "unavailable", "The CHIM-managed NPC roster is unavailable.");
				return;
			}
			pendingRosterRequest_ = request;
			const auto generation = generation_;
			RE::BSTSmartPointer<RE::BSScript::IStackCallbackFunctor> callback{ new ActorArrayCallback(
				[request, generation](RE::BSScript::Variable result) mutable {
					auto resultCopy = std::make_shared<RE::BSScript::Variable>(std::move(result));
					if (!EnqueueMain([request, generation, resultCopy = std::move(resultCopy)]() mutable {
						auto& shell = Instance();
						if (generation != shell.generation_) return;
						shell.OnManagedRoster(request, *resultCopy);
					})) {
						LogEvent("stock_roster", "main_queue_unavailable");
						// The shared Papyrus result is released on this thread if the task queue is unavailable.
					}
				}) };
			const bool queued = vm->impl->DispatchStaticCall(
				RE::BSFixedString("AIAgentFunctions"), RE::BSFixedString("findAllNearbyAgents"),
				RE::MakeFunctionArguments(), callback);
			LogEvent("stock_roster", queued ? "papyrus_queued" : "papyrus_queue_rejected");
			if (!queued) {
				pendingRosterRequest_.reset();
				RespondError(request, "unavailable", "CHIM did not return its managed NPC roster.");
			}
		}

		void OnManagedRoster(const dql::contract::Envelope& request, const RE::BSScript::Variable& result)
		{
			if (!pendingRosterRequest_ || pendingRosterRequest_->requestId != request.requestId ||
				request.nativeGeneration != std::to_string(generation_) || request.viewToken != viewToken_) {
				return;
			}
			if (!result.IsObjectArray()) {
				pendingRosterRequest_.reset();
				RespondError(request, "unavailable", "CHIM did not return its managed NPC roster.");
				return;
			}
			const auto array = result.GetArray();
			auto* vm = RE::SkyrimVM::GetSingleton();
			auto* handlePolicy = vm && vm->impl ? vm->impl->GetObjectHandlePolicy() : nullptr;
			if (!array || !handlePolicy) {
				pendingRosterRequest_.reset();
				RespondError(request, "unavailable", "The CHIM-managed NPC roster is unavailable.");
				return;
			}
			std::vector<RE::ActorHandle> handles;
			const auto count = std::min<std::size_t>(array->size(), dql::contract::kMaxArrayItems);
			handles.reserve(count);
			for (std::size_t i = 0; i < count; ++i) {
				const auto& actorValue = (*array)[static_cast<std::uint32_t>(i)];
				if (!actorValue.IsObject()) continue;
				const auto actorObject = actorValue.GetObject();
				if (!actorObject || !actorObject->IsValid()) continue;
				const auto vmHandle = actorObject->GetHandle();
				if (vmHandle == handlePolicy->EmptyHandle() || !handlePolicy->HandleIsType(RE::FormType::ActorCharacter, vmHandle)) continue;
				auto* actor = static_cast<RE::Actor*>(handlePolicy->GetObjectForHandle(RE::FormType::ActorCharacter, vmHandle));
				if (actor && !actor->IsDeleted() && !actor->IsDisabled()) handles.push_back(actor->GetHandle());
			}
			UpdateManagedRoster(handles, array->size() > dql::contract::kMaxArrayItems);
			if (!SubmitServerRequest(request, pendingRosterPayload_)) {
				pendingRosterRequest_.reset();
			}
		}

		void UpdateManagedRoster(const std::vector<RE::ActorHandle>& handles, bool sourceLimited)
		{
			struct ActorRecord
			{
				std::string label;
				RE::ActorHandle handle;
			};
			std::vector<ActorRecord> actors;
			actors.reserve(std::min<std::size_t>(handles.size(), dql::contract::kMaxArrayItems));
			for (const auto& handle : handles) {
				auto actorRef = handle.get();
				auto* actor = actorRef.get();
				if (!actor || actor->IsDeleted() || actor->IsDisabled()) continue;
				const char* rawLabel = actor->GetDisplayFullName();
				if (!rawLabel) rawLabel = actor->GetName();
				if (!rawLabel) continue;
				const auto rawLength = strnlen_s(rawLabel, 129);
				if (rawLength == 0 || rawLength > 128) {
					sourceLimited = true;
					continue;
				}
				auto label = dql::policy::CapUtf8(std::string_view(rawLabel, rawLength), 128);
				if (!label || label->empty() || label->size() != rawLength ||
					std::any_of(label->begin(), label->end(), [](unsigned char ch) { return ch < 0x20 || ch == 0x7F; })) {
					sourceLimited = true;
					continue;
				}
				actors.push_back({ std::move(*label), handle });
			}
			std::vector<std::string_view> labels;
			labels.reserve(actors.size());
			for (const auto& actor : actors) labels.push_back(actor.label);
			const auto names = dql::policy::CollectManagedNames(labels, 64);
			managedRoster_.clear();
			managedRosterNames_ = names.uniqueNames;
			for (const auto& name : names.uniqueNames) {
				const auto index = dql::policy::FindManagedActorIndex(labels, name);
				if (index) {
					managedRoster_.emplace(dql::policy::ManagedActorNameKey(name), actors[*index].handle);
				}
			}
			if (nativeRosterRevisionCounter_ == std::numeric_limits<std::uint64_t>::max()) nativeRosterRevisionCounter_ = 0;
			nativeRosterRevision_ = std::to_string(++nativeRosterRevisionCounter_);
			managedRosterLimited_ = sourceLimited || names.limited || !names.ambiguousNames.empty() || actors.size() > 64;
			pendingRosterPayload_ = {
				{ "managedNames", managedRosterNames_ },
				{ "nativeRosterRevision", nativeRosterRevision_ }
			};
		}

		std::optional<dql::policy::InstanceMetadata> InventoryExtraTypes(const RE::InventoryEntryData* entry) const
		{
			if (!entry || !entry->extraLists) {
				return dql::policy::InstanceMetadata::none;
			}
			bool hasMetadata = false;
			for (const auto* list : *entry->extraLists) {
				if (!list) {
					return dql::policy::InstanceMetadata::unsafe;
				}
				for (const auto& extra : *list) {
					if (extra.GetType() != RE::ExtraDataType::kCount) {
						return dql::policy::InstanceMetadata::unsafe;
					}
					hasMetadata = true;
				}
			}
			return hasMetadata ? dql::policy::InstanceMetadata::countOnly : dql::policy::InstanceMetadata::none;
		}

		dql::contract::Json BuildInventorySnapshot()
		{
			auto* player = RE::PlayerCharacter::GetSingleton();
			if (!player) {
				throw std::runtime_error("Player inventory is unavailable.");
			}
			if (inventoryRevisionCounter_ == std::numeric_limits<std::uint64_t>::max()) {
				inventoryRevisionCounter_ = 0;
			}
			inventoryRevision_ = std::to_string(++inventoryRevisionCounter_);
			inventorySelections_.clear();
			dql::contract::Json items = dql::contract::Json::array();
			const auto inventory = player->GetInventory();
			const auto availableGold = dql::inventory::GoldAmountFromInventory(inventory);
			for (const auto& [form, row] : inventory) {
				if (!form || row.first <= 0 || form->IsGold() || form->IsDeleted() || form->IsDynamicForm() || !form->IsInventoryObject()) {
					continue;
				}
				const auto* file = form->GetFile(0);
				if (!file) {
					continue;
				}
				auto formId = dql::policy::CanonicalBaseFormId(file->GetFilename(), form->GetLocalFormID(), form->IsDynamicForm());
				if (!formId) {
					continue;
				}
				const auto* entry = row.second.get();
				const auto extraTypes = InventoryExtraTypes(entry);
				dql::policy::InventoryTraits traits{
					.count = row.first,
					.stableForm = !form->IsDynamicForm(),
					.inventoryObject = form->IsInventoryObject(),
					.dynamicForm = form->IsDynamicForm(),
					.instanceMetadata = *extraTypes,
					.questObject = entry && entry->IsQuestObject(),
					.equipped = entry && entry->IsWorn(),
					.enchanted = entry && entry->IsEnchanted(),
					.favorited = entry && entry->IsFavorited(),
					.poisoned = entry && entry->IsPoisoned(),
					.leveled = entry && entry->IsLeveled()
				};
				if (!dql::policy::IsTransferableStack(traits)) {
					continue;
				}
				const char* rawLabel = form->GetName();
				if (!rawLabel) {
					continue;
				}
				auto label = dql::policy::CapUtf8(rawLabel, 128);
				if (!label || label->empty()) {
					continue;
				}
				if (items.size() >= dql::contract::kMaxArrayItems) {
					continue;
				}
				std::string itemKey = NewUuid();
				if (!dql::policy::IsUuid(itemKey) || inventorySelections_.contains(itemKey)) {
					continue;
				}
				inventorySelections_.emplace(itemKey, InventorySelection{ *formId, row.first, generation_ });
				items.push_back({ { "itemKey", itemKey }, { "label", *label }, { "availableQuantity", row.first } });
			}
			return {
				{ "inventoryRevision", inventoryRevision_ },
				{ "items", std::move(items) },
				{ "gold", { { "available", availableGold } } }
			};
		}

		static bool HasExactProperties(const dql::contract::Json& value,
			std::initializer_list<std::string_view> required,
			std::initializer_list<std::string_view> optional = {})
		{
			if (!value.is_object() || value.size() < required.size() || value.size() > required.size() + optional.size()) {
				return false;
			}
			for (const auto key : required) {
				if (!value.contains(std::string(key))) return false;
			}
			for (const auto& [key, _] : value.items()) {
				const bool isRequired = std::find(required.begin(), required.end(), key) != required.end();
				const bool isOptional = std::find(optional.begin(), optional.end(), key) != optional.end();
				if (!isRequired && !isOptional) return false;
			}
			return true;
		}

		static bool ReadNonnegativeInteger(const dql::contract::Json& value, std::int64_t& result)
		{
			if (!value.is_number_integer()) return false;
			if (value.is_number_unsigned()) {
				const auto unsignedValue = value.get<std::uint64_t>();
				if (unsignedValue > static_cast<std::uint64_t>((std::numeric_limits<std::int64_t>::max)())) return false;
				result = static_cast<std::int64_t>(unsignedValue);
			} else {
				result = value.get<std::int64_t>();
			}
			return result >= 0;
		}

		std::optional<std::int32_t> CurrentSafeCount(std::string_view formId, RE::PlayerCharacter* player) const
		{
			if (!player || formId.empty()) return std::nullopt;
			for (const auto& [form, row] : player->GetInventory()) {
				if (!form || row.first <= 0 || form->IsGold() || form->IsDeleted() || form->IsDynamicForm() ||
					!form->IsInventoryObject()) {
					continue;
				}
			const auto* file = form->GetFile(0);
				if (!file) continue;
				auto canonical = dql::policy::CanonicalBaseFormId(
					file->GetFilename(), form->GetLocalFormID(), form->IsDynamicForm());
				if (!canonical || *canonical != formId) continue;
				const auto* entry = row.second.get();
				const auto extraTypes = InventoryExtraTypes(entry);
				if (!extraTypes) return std::nullopt;
				dql::policy::InventoryTraits traits{
					.count = row.first,
					.stableForm = true,
					.inventoryObject = form->IsInventoryObject(),
					.dynamicForm = form->IsDynamicForm(),
					.instanceMetadata = *extraTypes,
					.questObject = entry && entry->IsQuestObject(),
					.equipped = entry && entry->IsWorn(),
					.enchanted = entry && entry->IsEnchanted(),
					.favorited = entry && entry->IsFavorited(),
					.poisoned = entry && entry->IsPoisoned(),
					.leveled = entry && entry->IsLeveled()
				};
				if (!dql::policy::IsTransferableStack(traits)) return std::nullopt;
				return row.first;
			}
			return std::nullopt;
		}

		ComposeResult PrepareComposePayload(const dql::contract::Envelope& request)
		{
			const auto& input = request.payload;
			if (!HasExactProperties(input,
				{ "operationId", "writerActorKey", "recipientActorKey", "body", "inventoryRevision", "attachments", "goldAmount" },
				{ "signatureActorKey" }) ||
				!input["operationId"].is_string() || !dql::policy::IsUuid(input["operationId"].get_ref<const std::string&>()) ||
				!input["writerActorKey"].is_string() || !input["recipientActorKey"].is_string() ||
				!input["body"].is_string() || !input["inventoryRevision"].is_string() ||
				!input["attachments"].is_array()) {
				return { std::nullopt, "invalid_request", "The correspondence request is invalid." };
			}
			const auto safeActorKey = [](const dql::contract::Json& value) {
				if (!value.is_string()) return false;
				const auto& text = value.get_ref<const std::string&>();
				return !text.empty() && text.size() <= 128 && dql::policy::IsSafeHeaderValue(text);
			};
			if (!safeActorKey(input["writerActorKey"]) || !safeActorKey(input["recipientActorKey"]) ||
				(input.contains("signatureActorKey") && !safeActorKey(input["signatureActorKey"]))) {
				return { std::nullopt, "invalid_request", "The correspondence participants are invalid." };
			}
			const auto& body = input["body"].get_ref<const std::string&>();
			if (!dql::policy::IsAllowedPlayerText(body)) {
				return { std::nullopt, "invalid_request", "The letter text is invalid or exceeds its limit." };
			}
			const auto& revision = input["inventoryRevision"].get_ref<const std::string&>();
			if (revision.empty() || revision.size() > 128 || revision != inventoryRevision_) {
				return { std::nullopt, "stale_revision", "Refresh the player inventory before sending." };
			}
			std::int64_t goldAmount = 0;
			if (!ReadNonnegativeInteger(input["goldAmount"], goldAmount)) {
				return { std::nullopt, "invalid_request", "The gold amount is invalid." };
			}
			if (input["attachments"].size() > 8) {
				return { std::nullopt, "invalid_request", "The attachment selection exceeds its limit." };
			}
			auto* player = RE::PlayerCharacter::GetSingleton();
			if (!player) {
				return { std::nullopt, "unavailable", "The player inventory is unavailable." };
			}
			std::vector<dql::policy::TransferLine> lines;
			std::vector<std::string> formIds;
			std::unordered_set<std::string> resolvedForms;
			lines.reserve(input["attachments"].size());
			formIds.reserve(input["attachments"].size());
			for (const auto& attachment : input["attachments"]) {
				if (!HasExactProperties(attachment, { "itemKey", "quantity" }) ||
					!attachment["itemKey"].is_string()) {
					return { std::nullopt, "invalid_request", "An attachment selection is invalid." };
				}
				const auto& itemKey = attachment["itemKey"].get_ref<const std::string&>();
				std::int64_t quantity = 0;
				if (!ReadNonnegativeInteger(attachment["quantity"], quantity) || quantity == 0) {
					return { std::nullopt, "invalid_request", "An attachment quantity is invalid." };
				}
				const auto selection = inventorySelections_.find(itemKey);
				if (selection == inventorySelections_.end() || selection->second.generation != generation_) {
					return { std::nullopt, "stale_revision", "Refresh the player inventory before sending." };
				}
				const auto currentCount = CurrentSafeCount(selection->second.formId, player);
				if (!currentCount) {
					return { std::nullopt, "stale_revision", "An attachment is no longer a safe transferable stack." };
				}
				const auto available = std::min<std::int64_t>(selection->second.availableQuantity, *currentCount);
				lines.push_back({ itemKey, quantity, available });
				if (!resolvedForms.insert(selection->second.formId).second) {
					return { std::nullopt, "invalid_request", "Duplicate base forms cannot be attached twice." };
				}
				formIds.push_back(selection->second.formId);
			}
			const auto availableGold = dql::inventory::GoldAmountFromInventory(player->GetInventory());
			if (!dql::policy::ValidateTransferLines(lines, goldAmount, availableGold)) {
				return { std::nullopt, "stale_revision", "The requested items or gold are no longer available." };
			}
			dql::contract::Json attachments = dql::contract::Json::array();
			for (std::size_t i = 0; i < formIds.size(); ++i) {
				attachments.push_back({ { "form_id", formIds[i] }, { "quantity", lines[i].requestedQuantity } });
			}
			dql::contract::Json normalized{
				{ "operationId", input["operationId"] },
				{ "writerActorKey", input["writerActorKey"] },
				{ "recipientActorKey", input["recipientActorKey"] },
				{ "body", body },
				{ "inventoryRevision", revision },
				{ "goldAmount", goldAmount },
				{ "attachments", std::move(attachments) }
			};
			if (input.contains("signatureActorKey")) normalized["signatureActorKey"] = input["signatureActorKey"];
			return { std::move(normalized), {}, {} };
		}

		void LoadOpenKey()
		{
			const auto path = GetPluginIniPath();
			if (!path) {
				openKeyCode_.store(-1, std::memory_order_relaxed);
				return;
			}
			const auto value = static_cast<std::int32_t>(GetPrivateProfileIntW(
				L"Input", L"OpenKeyCode", static_cast<UINT>(-1), path->c_str()));
			const bool supported = value == -1 || (value >= 0 && value < SKSE::InputMap::kMacro_NumKeyboardKeys) ||
				(value >= SKSE::InputMap::kMacro_GamepadOffset && value < SKSE::InputMap::kMaxMacros);
			const auto validValue = supported ? value : -1;
			openKeyCode_.store(validValue, std::memory_order_relaxed);
		}

		static void PersistOpenKey(std::int32_t keyCode)
		{
			if (const auto path = GetPluginIniPath()) {
				const auto value = std::to_wstring(keyCode);
				WritePrivateProfileStringW(L"Input", L"OpenKeyCode", value.c_str(), path->c_str());
			}
		}

		void OpenView()
		{
			if (!prisma_) {
				LogEvent("view_open", "prisma_unavailable");
				return;
			}
			if (IsOwnViewFocused()) {
				return;
			}
			if (prisma_->HasAnyActiveFocus()) {
				LogEvent("view_open", "other_view_focused");
				return;
			}
			auto* ui = RE::UI::GetSingleton();
			const bool uiAvailable = ui != nullptr;
			const bool mainOrLoadingMenu = uiAvailable && (ui->IsApplicationMenuOpen() ||
				ui->IsMenuOpen("Main Menu") || ui->IsMenuOpen("Loading Menu"));
			if (!dql::policy::CanOpenView(uiAvailable, prisma_->HasAnyActiveFocus(),
				uiAvailable && ui->GameIsPaused(), uiAvailable && ui->IsModalMenuOpen(),
				uiAvailable && ui->IsMenuOpen("Console"), uiAvailable && ui->IsMenuOpen("Dialogue Menu"), mainOrLoadingMenu)) {
				LogEvent("view_open", uiAvailable ? "blocked_by_game_ui" : "game_ui_unavailable");
				return;
			}
			viewToken_ = NewUuid();
			if (viewToken_.empty()) {
				LogEvent("view_open", "token_unavailable");
				return;
			}
			ClearServerAccess();
			initializeState_.ResetSent();
			if (IsOwnViewValid()) {
				prisma_->Show(view_);
				if (!prisma_->Focus(view_, false, false)) {
					prisma_->Hide(view_);
					viewToken_.clear();
					LogEvent("view_open", "focus_rejected");
					return;
				}
				viewReadyToInitialize_ = true;
				LogEvent("view_open", "reused");
				SendInitialize();
				return;
			}
			initializeState_.Reset();
			viewReadyToInitialize_ = false;
			creatingView_ = true;
			const auto createdView = prisma_->CreateView(kViewPath.data(), &DomReady);
			view_ = createdView;
			creatingView_ = false;
			if (!IsOwnViewValid()) {
				view_ = 0;
				initializeState_.Reset();
				viewToken_.clear();
				LogEvent("view_open", "create_failed");
				return;
			}
			prisma_->RegisterJSListener(view_, "departmentRequest", &RequestTrampoline);
			prisma_->Show(view_);
			if (!prisma_->Focus(view_, false, false)) {
				creatingView_ = false;
				LogEvent("view_open", "focus_rejected");
				CloseView();
				return;
			}
			viewReadyToInitialize_ = true;
			LogEvent("view_open", "created");
			if (initializeState_.IsCurrentDomReady(view_)) {
				SendInitialize();
			}
		}

		void OnDomReady(PrismaView view)
		{
			initializeState_.ObserveDomReady(view_, view, creatingView_);
			if (initializeState_.IsCurrentDomReady(view_)) {
				LogEvent("dom_ready", "current_view");
				SendInitialize();
			} else {
				LogEvent("dom_ready", "stale_or_unassigned_view");
			}
		}

		void CloseView(bool notifyUI = true)
		{
			if (!viewToken_.empty()) {
				transport_.CancelView(viewToken_, std::to_string(generation_), false);
			}
			if (IsOwnViewValid()) {
				if (dql::policy::ShouldNotifyUiBeforeNativeClose(!notifyUI, IsOwnViewFocused())) {
					SendNavigation(dql::policy::NavigationCommand::back);
				}
				if (prisma_->HasFocus(view_)) {
					prisma_->Unfocus(view_);
				}
				prisma_->Hide(view_);
			}
			viewToken_.clear();
			ClearServerAccess();
			ClearConnectionClaim();
			ClearInventorySnapshot();
			ClearManagedRoster();
			initializeState_.ResetSent();
			creatingView_ = false;
			viewReadyToInitialize_ = IsOwnViewValid();
		}

		void DestroyView()
		{
			if (!viewToken_.empty()) {
				transport_.CancelView(viewToken_, std::to_string(generation_), true);
			}
			if (IsOwnViewValid()) {
				if (prisma_->HasFocus(view_)) {
					prisma_->Unfocus(view_);
				}
				prisma_->Hide(view_);
				prisma_->Destroy(view_);
			}
			view_ = 0;
			viewToken_.clear();
			ClearServerAccess();
			ClearConnectionClaim();
			viewReadyToInitialize_ = false;
			initializeState_.Reset();
			creatingView_ = false;
		}

		void SendInitialize()
		{
			if (!prisma_ || !IsOwnViewValid()) {
				LogEvent("initialize", "view_unavailable");
				return;
			}
			if (!initializeState_.TryMarkSent(view_, viewReadyToInitialize_, !viewToken_.empty())) return;
			const auto payload = dql::contract::Json{
				{ "version", 1 }, { "viewToken", viewToken_ },
				{ "nativeGeneration", std::to_string(generation_) }, { "serverContext", nullptr }
			}.dump();
			const auto script = dql::policy::BuildInitializeInvokeScript(payload);
			prisma_->Invoke(view_, script.c_str(), &InitializeResultTrampoline);
			LogEvent("initialize", "dispatched");
		}

		static void InitializeResultTrampoline(const char* result) noexcept
		{
			try {
				if (!result) {
					LogEvent("initialize_callback", "missing_result");
					return;
				}
				const auto length = strnlen_s(result, kMaxInitializeCallbackBytes + 1);
				if (length == 0 || length > kMaxInitializeCallbackBytes) {
					LogEvent("initialize_callback", length > kMaxInitializeCallbackBytes ? "result_too_large" : "empty_result");
					return;
				}
				std::string boundedResult(result, length);
				if (!EnqueueMain([boundedResult = std::move(boundedResult)]() mutable {
					Instance().HandleInitializeResult(std::move(boundedResult));
				})) {
					LogEvent("initialize_callback", "main_queue_unavailable");
				}
			} catch (...) {
				LogEvent("initialize_callback", "callback_error");
			}
		}

		void HandleInitializeResult(std::string result) noexcept
		{
			try {
				if (result.empty() || result.size() > kMaxInitializeCallbackBytes) {
					LogEvent("initialize_callback", "invalid_result_size");
					return;
				}
				const auto value = dql::contract::Json::parse(result, nullptr, false);
				if (value.is_discarded() || !HasExactProperties(value,
					{ "viewToken", "nativeGeneration", "accepted", "status" }) ||
					!value["viewToken"].is_string() || !value["nativeGeneration"].is_string() ||
					!value["accepted"].is_boolean() || !value["status"].is_string()) {
					LogEvent("initialize_callback", "invalid_result");
					return;
				}
				const auto& token = value["viewToken"].get_ref<const std::string&>();
				const auto& generation = value["nativeGeneration"].get_ref<const std::string&>();
				const auto& status = value["status"].get_ref<const std::string&>();
				const bool accepted = value["accepted"].get<bool>();
				const bool knownStatus = status == "accepted" || status == "rejected" ||
					status == "handler_missing" || status == "exception";
				if (!dql::policy::IsUuid(token) || !dql::policy::IsGeneration(generation) || !knownStatus ||
					(accepted && status != "accepted") || (!accepted && status == "accepted")) {
					LogEvent("initialize_callback", "invalid_result");
					return;
				}
				if (!IsOwnViewValid() || token != viewToken_ || generation != std::to_string(generation_)) {
					LogEvent("initialize_callback", "stale_result");
					return;
				}
				LogEvent("initialize", accepted ? "accepted" : status);
			} catch (...) {
				LogEvent("initialize_callback", "result_error");
			}
		}

		void SendNavigation(dql::policy::NavigationCommand command)
		{
			if (!IsOwnViewFocused() || viewToken_.empty()) {
				return;
			}
			const auto payload = dql::contract::Json{
				{ "version", 1 }, { "viewToken", viewToken_ },
				{ "nativeGeneration", std::to_string(generation_) }, { "command", CommandName(command) }
			}.dump();
			prisma_->InteropCall(view_, "departmentNavigate", payload.c_str());
		}

		static bool IsServerWriteOperation(std::string_view operation) noexcept
		{
			return operation == "pcv.arm" || operation == "pcv.end" || operation == "correspondence.compose" ||
				operation == "correspondence.resume" || operation == "correspondence.receipt.check" || operation == "brainwash.draft" ||
				operation == "brainwash.apply" || operation == "brainwash.undo";
		}

		bool IsCurrentRequest(const dql::contract::Envelope& request) const
		{
			return IsOwnViewValid() && request.viewToken == viewToken_ &&
				request.nativeGeneration == std::to_string(generation_) &&
				(request.operation == "bootstrap" || request.operation == "connection.begin" ||
					request.operation == "connection.status" ||
					(request.serverContext && *request.serverContext == serverContext_));
		}

		dql::policy::NativeAccessState AccessState() const noexcept
		{
			return {
				.serverContext = serverContext_,
				.authenticated = serverAuthenticated_,
				.compose = serverAccessCompose_,
				.correspondenceReady = serverCapabilityCorrespondence_,
				.pcv = serverAccessPcv_,
				.pcvReady = serverCapabilityPcv_,
				.brainwash = serverAccessBrainwash_,
				.brainwashReady = serverCapabilityBrainwash_
			};
		}

		void AdoptBootstrapData(const dql::contract::Json& data)
		{
			ClearServerAccess();
			if (!data["authenticated"].get<bool>()) {
				return;
			}
			serverAuthenticated_ = true;
			serverContext_ = data["serverContext"].get<std::string>();
			const auto scopeToken = data["scopeToken"].get<std::string>();
			SetSendIdentity(scopeToken);
			serverAccessPcv_ = data["access"]["pcv"].get<bool>();
			serverAccessInspector_ = data["access"]["inspector"].get<bool>();
			serverAccessCompose_ = data["access"]["compose"].get<bool>();
			serverAccessAuthorDetail_ = data["access"]["authorDetail"].get<bool>();
			serverAccessBrainwash_ = data["access"]["brainwash"].get<bool>();
			serverCapabilityPcv_ = data["capabilities"]["pcv"].get<bool>();
			serverCapabilityMp_ = data["capabilities"]["mp"].get<bool>();
			serverCapabilitySas_ = data["capabilities"]["sas"].get<bool>();
			serverCapabilityCorrespondence_ = data["capabilities"]["correspondence"].get<bool>();
			serverCapabilityBrainwash_ = data["capabilities"]["brainwash"].get<bool>();
		}

		void RespondRaw(const dql::contract::Envelope& request, std::string_view raw)
		{
			const auto maxResponseBytes = request.operation == "brainwash.card.read" || request.operation == "brainwash.draft" ||
				request.operation == "brainwash.apply" || request.operation == "brainwash.undo" ?
				dql::contract::kMaxProfileEnvelopeBytes : dql::contract::kMaxEnvelopeBytes;
			if (!IsCurrentRequest(request) || raw.empty() || raw.size() > maxResponseBytes) return;
			std::string value(raw);
			StringWiper wipeValue(value);
			prisma_->InteropCall(view_, "departmentReceive", value.c_str());
		}

		void RespondServerWriteState(const dql::contract::Envelope& request, std::string_view state)
		{
			if (!request.payload.is_object() || !request.payload.contains("operationId") ||
				!request.payload["operationId"].is_string()) {
				RespondError(request, "invalid_response", "The operation result could not be correlated.");
				return;
			}
			Respond(request, { { "operationId", request.payload["operationId"] }, { "state", state } });
		}

		void HandleConnectionOperation(const dql::contract::Envelope& request, dql::connection::Action action)
		{
			if (!IsCurrentRequest(request)) return;
			LogEvent("connection", action == dql::connection::Action::begin ? "begin_requested" : "status_requested");
			if (serverAuthenticated_) {
				RespondPreDispatchError(request, "unauthorized", "Connection approval is available only before pairing.");
				return;
			}
			if (connectionRequestInFlight_.exchange(true, std::memory_order_acq_rel)) {
				RespondPreDispatchError(request, "busy", "A connection request is already in progress.");
				return;
			}
			auto releaseConnectionRequest = [this] { connectionRequestInFlight_.store(false, std::memory_order_release); };
			if (transport_.HasInFlightWrites()) {
				releaseConnectionRequest();
				RespondPreDispatchError(request, "busy", "Wait for the current Department write to finish before connecting.");
				return;
			}

			std::wstring endpointKey;
			std::wstring trustedHttpBase;
			if (!ConnectionDestination(endpointKey, trustedHttpBase)) {
				releaseConnectionRequest();
				LogEvent("connection", "destination_unavailable");
				RespondPreDispatchError(request, "connection_setup_required",
					"CHIM's configured server destination is unavailable or invalid.");
				return;
			}

			std::string claimId;
			if (action == dql::connection::Action::status) {
				if (!IsCurrentConnectionClaim(request, claimId_, endpointKey)) {
					releaseConnectionRequest();
					LogEvent("connection", "claim_unavailable");
					RespondPreDispatchError(request, "unavailable", "There is no pending connection approval in this view.");
					return;
				}
				claimId = claimId_;
			} else if (IsCurrentConnectionClaim(request, claimId_, endpointKey)) {
				claimId = claimId_;
			} else {
				claimId = NewUuid();
				if (claimId.empty()) {
					releaseConnectionRequest();
					RespondPreDispatchError(request, "unavailable", "The connection request could not be prepared.");
					return;
				}
				claimId_ = claimId;
				claimViewToken_ = request.viewToken;
				claimGeneration_ = request.nativeGeneration;
				claimEndpointKey_ = endpointKey;
			}

			dql::contract::Json body;
			if (action == dql::connection::Action::begin) {
				std::string configuredToken;
				const bool hasConfiguredToken = ConfiguredPairingToken(configuredToken);
				StringWiper wipeConfigured(configuredToken);
				std::string bearer;
				if (!ResolvePairingToken(endpointKey,
					hasConfiguredToken ? std::string_view(configuredToken) : std::string_view{}, bearer)) {
					releaseConnectionRequest();
					RespondPreDispatchError(request, "connection_secure_storage_failed",
						"Windows could not securely load or store the connection credential.");
					return;
				}
				StringWiper wipeBearer(bearer);
				SetPairingToken(bearer);
				auto tokenHash = PairingTokenHash(bearer);
				if (!tokenHash) {
					releaseConnectionRequest();
					RespondPreDispatchError(request, "connection_secure_storage_failed",
						"The connection credential could not be prepared securely.");
					return;
				}
				StringWiper wipeHash(*tokenHash);
				body = dql::connection::MakeBeginRequest(claimId, *tokenHash);
			} else {
				body = dql::connection::MakeStatusRequest(claimId);
			}

			ConnectionHttpContext context{
				.uiRequest = request, .action = action, .claimId = claimId, .endpointKey = endpointKey
			};
			dql::http::HttpRequest httpRequest{
				.requestId = request.requestId,
				.viewToken = request.viewToken,
				.nativeGeneration = request.nativeGeneration,
				.operation = request.operation,
				.envelopeJson = body.dump(),
				.serverBase = serverBase_,
				.trustedHttpBase = trustedHttpBase,
				.bearerToken = {},
				.isWrite = action == dql::connection::Action::begin,
				.route = dql::http::Route::connection
			};
			const auto submitted = transport_.Submit(std::move(httpRequest),
				[context = std::move(context)](dql::http::HttpResult result) mutable {
					auto resultCopy = std::make_shared<dql::http::HttpResult>(std::move(result));
					if (!EnqueueMain([context = std::move(context), resultCopy = std::move(resultCopy)]() mutable {
						Instance().OnConnectionCompletion(context, std::move(*resultCopy));
					})) {
						LogEvent("connection_completion", "main_queue_unavailable");
						Instance().connectionRequestInFlight_.store(false, std::memory_order_release);
					}
				});
			if (!submitted.queued) {
				releaseConnectionRequest();
				LogEvent("connection_http", HttpErrorName(submitted.errorCode));
				RespondPreDispatchError(request, submitted.errorCode == dql::http::ErrorCode::queueFull ? "busy" : "unavailable",
					"The connection request could not be queued.");
			} else {
				LogEvent("connection_http", "queued");
			}
		}

		void OnConnectionCompletion(const ConnectionHttpContext& context, dql::http::HttpResult result)
		{
			[[maybe_unused]] const ConnectionFlightGuard flightGuard(connectionRequestInFlight_);
			StringWiper wipeBody(result.body);
			dql::contract::JsonParseResult parsed;
			std::optional<dql::connection::ClaimResponse> claim;
			if (result.outcome == dql::http::Outcome::completed && result.statusCode >= 200 && result.statusCode < 300) {
				parsed = dql::contract::ParseBoundedJson(result.body);
				if (parsed.value) claim = dql::connection::ParseClaimResponse(*parsed.value, context.claimId);
			}
			const auto serverError = result.outcome != dql::http::Outcome::completed ? std::string_view("none") :
				result.statusCode < 200 || result.statusCode >= 300 ? std::string_view("unavailable") :
				claim ? std::string_view("none") : std::string_view("invalid_response");
			LogHttpResult("connection_http", context.uiRequest.operation, context.uiRequest.requestId, result, serverError);
			const auto& request = context.uiRequest;
			if (!IsCurrentRequest(request)) return;
			if (serverAuthenticated_) {
				RespondError(request, "unauthorized", "Connection approval is no longer available after pairing.");
				return;
			}
			std::wstring currentEndpointKey;
			std::wstring trustedHttpBase;
			if (!ConnectionDestination(currentEndpointKey, trustedHttpBase) || currentEndpointKey != context.endpointKey ||
				!IsCurrentConnectionClaim(request, context.claimId, currentEndpointKey)) {
				ClearConnectionClaim();
				RespondError(request, "connection_setup_required", "CHIM's configured server destination changed during connection setup.");
				return;
			}
			static_cast<void>(trustedHttpBase);
			if (result.outcome != dql::http::Outcome::completed || result.statusCode < 200 || result.statusCode >= 300) {
				RespondError(request, "unavailable", "The connection service did not return a complete response.");
				return;
			}
			if (!parsed.value) {
				RespondError(request, "invalid_response", "The connection service returned an invalid response.");
				return;
			}
			if (!claim) {
				RespondError(request, "invalid_response", "The connection service returned an invalid approval state.");
				return;
			}
			LogEvent("connection_claim", claim->state == "pending" ? "pending" :
				claim->state == "approved" ? "approved" : "expired");

			if (context.action == dql::connection::Action::begin && claim->state == "pending") {
				std::string pairingToken;
				if (!ConfiguredPairingToken(pairingToken)) {
					RespondError(request, "connection_secure_storage_failed", "The connection credential is unavailable in native secure storage.");
					return;
				}
				StringWiper wipePairingToken(pairingToken);
				auto tokenHash = PairingTokenHash(pairingToken);
				if (!tokenHash) {
					RespondError(request, "connection_secure_storage_failed", "The connection credential could not be prepared securely.");
					return;
				}
				StringWiper wipeTokenHash(*tokenHash);
				auto event = dql::connection::MakeClaimEvent(context.claimId, *tokenHash);
				if (!event) {
					RespondError(request, "unavailable", "The connection event could not be prepared.");
					return;
				}
				StringWiper wipeEventTokenHash(event->tokenHash);
				StringWiper wipeEventMessage(event->message);
				auto* vm = RE::SkyrimVM::GetSingleton();
				if (!vm || !vm->impl) {
					LogEvent("connection_papyrus", "vm_unavailable");
					RespondError(request, "unavailable", "CHIM's native event queue is unavailable.");
					return;
				}
				RE::BSTSmartPointer<RE::BSScript::IStackCallbackFunctor> noCallback{};
				const bool queued = NativeDestinationMatches() && vm->impl->DispatchStaticCall(
					RE::BSFixedString("AIAgentFunctions"), RE::BSFixedString("logMessage"),
					RE::MakeFunctionArguments(RE::BSFixedString(event->message),
						RE::BSFixedString(event->type)), noCallback);
				LogEvent("connection_papyrus", queued ? "event_queued" : "event_queue_rejected");
				if (!queued) {
					if (!NativeDestinationMatches()) {
						ClearConnectionClaim();
						RespondError(request, "connection_setup_required", "CHIM's configured startup destination changed before the connection event was queued.");
					} else {
						RespondError(request, "unavailable", "CHIM could not queue the connection event.");
					}
					return;
				}
				Respond(request, { { "state", "pending" } });
				return;
			}

			if (claim->state == "approved" || claim->state == "expired") ClearConnectionClaim();
			Respond(request, { { "state", claim->state } });
		}

		bool SubmitServerRequest(const dql::contract::Envelope& request, dql::contract::Json payload)
		{
			const bool bootstrap = request.operation == "bootstrap";
			const auto stage = bootstrap ? std::string_view("bootstrap") : std::string_view("department_http");
			if (!IsCurrentRequest(request)) {
				LogEvent(stage, "stale_request");
				return false;
			}
			std::wstring endpointKey;
			std::wstring trustedHttpBase;
			if (!ConnectionDestination(endpointKey, trustedHttpBase)) {
				LogEvent(stage, "destination_unavailable");
				if (request.operation == "bootstrap") ClearServerAccess();
				if (IsServerWriteOperation(request.operation)) {
					RespondPreDispatchError(request, "unavailable", stockIniPresentAtStartup_ || serverBaseFromStockIni_ || serverBaseFromDiscovery_ ?
						"The CHIM startup destination is missing, changed, or invalid." : "The Department server is not configured.");
				}
				else RespondError(request, "unavailable", stockIniPresentAtStartup_ || serverBaseFromStockIni_ || serverBaseFromDiscovery_ ?
					"The CHIM startup destination is missing, changed, or invalid." : "The Department server is not configured.");
				return false;
			}
			static_cast<void>(endpointKey);
			const dql::contract::Json envelope{
				{ "version", 1 }, { "requestId", request.requestId }, { "operation", request.operation },
				{ "context", {
					{ "viewToken", request.viewToken },
					{ "nativeGeneration", request.nativeGeneration },
					{ "serverContext", request.serverContext ? dql::contract::Json(*request.serverContext) : dql::contract::Json(nullptr) }
				} },
				{ "payload", std::move(payload) }
			};
			dql::http::HttpRequest httpRequest{
				.requestId = request.requestId,
				.viewToken = request.viewToken,
				.nativeGeneration = request.nativeGeneration,
				.operation = request.operation,
				.envelopeJson = envelope.dump(),
				.serverBase = serverBase_,
				.trustedHttpBase = trustedHttpBase,
				.bearerToken = pairToken_,
				.isWrite = IsServerWriteOperation(request.operation)
			};
			const auto submitted = transport_.Submit(std::move(httpRequest), [request](dql::http::HttpResult result) mutable {
				auto resultCopy = std::make_shared<dql::http::HttpResult>(std::move(result));
				if (!EnqueueMain([request, resultCopy = std::move(resultCopy)]() mutable {
					Instance().OnServerCompletion(request, std::move(*resultCopy));
				})) {
					LogEvent(request.operation == "bootstrap" ? "bootstrap_http" : "department_http",
						"main_queue_unavailable");
				}
			});
			if (!submitted.queued) {
				LogEvent(stage, HttpErrorName(submitted.errorCode));
				if (request.operation == "bootstrap") ClearServerAccess();
				if (IsServerWriteOperation(request.operation)) {
					RespondPreDispatchError(request, submitted.errorCode == dql::http::ErrorCode::queueFull ? "busy" : "unavailable",
						"The Department server request could not be queued.");
				} else {
					RespondError(request, submitted.errorCode == dql::http::ErrorCode::queueFull ? "busy" : "unavailable",
						"The Department server request could not be queued.");
				}
				return false;
			}
			LogEvent(stage, "queued");
			return true;
		}

		void OnServerCompletion(const dql::contract::Envelope& request, dql::http::HttpResult result)
		{
			const bool bootstrap = request.operation == "bootstrap";
			const auto stage = bootstrap ? std::string_view("bootstrap_http") : std::string_view("department_http");
			if (!IsCurrentRequest(request)) {
				LogHttpResult(stage, request.operation, request.requestId, result, "other");
				LogEvent(stage, "stale_completion");
				return;
			}
			dql::contract::JsonParseResult parsed;
			if (result.outcome == dql::http::Outcome::completed) {
				parsed = dql::contract::ParseServerResponse(result.body, request);
			}
			const auto serverError = result.outcome != dql::http::Outcome::completed ? std::string_view("none") :
				!parsed.value ? std::string_view("invalid_response") :
				parsed.value->at("ok").get<bool>() ? std::string_view("none") :
				SafeErrorCode(parsed.value->at("error").at("code").get_ref<const std::string&>());
			LogHttpResult(stage, request.operation, request.requestId, result, serverError);
			if (result.outcome != dql::http::Outcome::completed) {
				if (bootstrap) LogEvent("bootstrap", "transport_incomplete");
				if (request.operation == "bootstrap") ClearServerAccess();
				if (request.operation == "pcv.roster.read") pendingRosterRequest_.reset();
				if (IsServerWriteOperation(request.operation)) {
					RespondServerWriteState(request, result.outcome == dql::http::Outcome::rejected ? "rejected" : "unknown");
				} else {
					RespondError(request, result.errorCode == dql::http::ErrorCode::timeout ? "unavailable" : "unavailable",
						"The Department server did not return a complete response.");
				}
				return;
			}
			if (!parsed.value) {
				if (bootstrap) LogEvent("bootstrap", SafeErrorCode(parsed.errorCode));
				if (request.operation == "bootstrap") ClearServerAccess();
				if (request.operation == "pcv.roster.read") pendingRosterRequest_.reset();
				if (IsServerWriteOperation(request.operation)) RespondServerWriteState(request, "unknown");
				else RespondError(request, "invalid_response", "The Department server returned an invalid response.");
				return;
			}
			const auto& response = *parsed.value;
			const bool ok = response["ok"].get<bool>();
			if (result.statusCode < 200 || result.statusCode >= 300) {
				if (bootstrap) LogEvent("bootstrap", "http_rejected");
				if (request.operation == "bootstrap") ClearServerAccess();
				if (request.operation == "pcv.roster.read") pendingRosterRequest_.reset();
				if (IsServerWriteOperation(request.operation) && ok) RespondServerWriteState(request, "unknown");
				else RespondRaw(request, result.body);
				return;
			}
			if (!ok) {
				const auto& errorCode = response["error"]["code"].get_ref<const std::string&>();
				LogEvent(bootstrap ? "bootstrap" : "server_response", SafeErrorCode(errorCode));
				if (errorCode == "unauthorized" || errorCode == "forbidden" || errorCode == "stale_context") ClearServerAccess();
				if (request.operation == "bootstrap") ClearServerAccess();
				if (request.operation == "pcv.roster.read") pendingRosterRequest_.reset();
				RespondRaw(request, result.body);
				return;
			}
			if (request.operation == "bootstrap") {
				if (!IsBootstrapData(request, response)) {
					LogEvent("bootstrap", "invalid_access");
					ClearServerAccess();
					RespondError(request, "invalid_response", "The Department server returned invalid access information.");
					return;
				}
				AdoptBootstrapData(response["data"]);
				LogEvent("bootstrap", serverAuthenticated_ ? "authenticated" : "authentication_required");
			}
			if (request.operation == "pcv.roster.read") {
				auto data = response["data"];
				if (!ValidateAndMergeRoster(data)) {
					pendingRosterRequest_.reset();
					RespondError(request, "stale_context", "The managed NPC roster changed. Refresh it before continuing.");
					return;
				}
				pendingRosterRequest_.reset();
				Respond(request, data);
				return;
			}
			RespondRaw(request, result.body);
		}

		bool ValidateAndMergeRoster(dql::contract::Json& data)
		{
			if (!HasExactProperties(data, { "revision", "state", "actors", "limited" }) ||
				!data["revision"].is_string() || data["revision"].get_ref<const std::string&>() != nativeRosterRevision_ ||
				!data["state"].is_string() || !data["actors"].is_array() || !data["limited"].is_boolean() ||
				data["actors"].size() > dql::contract::kMaxArrayItems) return false;
			const auto& state = data["state"].get_ref<const std::string&>();
			if (state != "ready" && state != "empty" && state != "missing" && state != "stale" &&
				state != "unavailable") return false;
			std::unordered_set<std::string> actorKeys;
			std::unordered_set<std::string> labels;
			std::unordered_map<std::string, RE::ActorHandle> managedActorKeys;
			std::unordered_map<std::string, std::string> managedActorLabels;
			const bool ready = data["state"].get_ref<const std::string&>() == "ready";
			for (const auto& actor : data["actors"]) {
				if (!HasExactProperties(actor, { "actorKey", "label", "eligibility", "reason" }) ||
					!actor["actorKey"].is_string() || !actor["label"].is_string() ||
					!actor["eligibility"].is_string() || !(actor["reason"].is_null() || actor["reason"].is_string())) return false;
				const auto& actorKey = actor["actorKey"].get_ref<const std::string&>();
				const auto& label = actor["label"].get_ref<const std::string&>();
				const auto& eligibility = actor["eligibility"].get_ref<const std::string&>();
				if (!IsCanonicalNpcActorKey(actorKey) || label.empty() || label.size() > 128 ||
					(eligibility != "eligible" && eligibility != "ineligible") ||
					(data["actors"].size() > 0 && actor["reason"].is_string() &&
						(actor["reason"].get_ref<const std::string&>().empty() || actor["reason"].get_ref<const std::string&>().size() > 64 ||
							!dql::policy::IsSafeHeaderValue(actor["reason"].get_ref<const std::string&>())))) return false;
				const auto folded = dql::policy::ManagedActorNameKey(label);
				if (!managedRoster_.contains(folded) || !actorKeys.insert(actorKey).second || !labels.insert(folded).second) return false;
				if (ready && eligibility == "eligible") {
					managedActorKeys.emplace(actorKey, managedRoster_.at(folded));
					managedActorLabels.emplace(actorKey, label);
				}
			}
			managedActorKeys_ = std::move(managedActorKeys);
			managedActorLabels_ = std::move(managedActorLabels);
			managedRosterReady_ = ready;
			data["limited"] = data["limited"].get<bool>() || managedRosterLimited_;
			return true;
		}

		std::optional<std::string> ReadActorName(RE::Actor* actor) const
		{
			if (!actor || actor->IsDeleted() || actor->IsDisabled() || actor->IsDead()) return std::nullopt;
			const char* rawName = actor->GetDisplayFullName();
			if (!rawName) rawName = actor->GetName();
			if (!rawName) return std::nullopt;
			const auto length = strnlen_s(rawName, 129);
			if (length == 0 || length > 128) return std::nullopt;
			auto name = dql::policy::CapUtf8(std::string_view(rawName, length), 128);
			if (!name || name->size() != length || std::any_of(name->begin(), name->end(), [](unsigned char ch) {
				return ch < 0x20 || ch == 0x7F;
			})) return std::nullopt;
			return name;
		}

		std::optional<RE::ActorHandle> ResolveFreshPcvActor(std::string_view actorKey,
			const RE::BSScript::Variable& result, dql::companion::TargetIdentity& target) const
		{
			if (!managedRosterReady_ || !IsCanonicalNpcActorKey(actorKey) || !managedActorKeys_.contains(std::string(actorKey))) {
				return std::nullopt;
			}
			const auto mappedActor = managedActorKeys_.find(std::string(actorKey));
			auto mappedRef = mappedActor->second.get();
			auto* mapped = mappedRef.get();
			if (!mapped || mapped->IsDeleted() || mapped->IsDisabled() || mapped->IsDead()) return std::nullopt;
			const auto expected = managedActorLabels_.find(std::string(actorKey));
			if (expected == managedActorLabels_.end() || !result.IsObjectArray()) return std::nullopt;
			const auto array = result.GetArray();
			auto* vm = RE::SkyrimVM::GetSingleton();
			auto* policy = vm && vm->impl ? vm->impl->GetObjectHandlePolicy() : nullptr;
			if (!array || !policy) return std::nullopt;

			dql::companion::FreshActorNameMatch freshMatch(expected->second, mapped);
			std::optional<RE::ActorHandle> matched;
			std::optional<std::string> matchedName;
			std::uint32_t matchedFormId{};
			const auto count = std::min<std::size_t>(array->size(), dql::contract::kMaxArrayItems);
			for (std::size_t i = 0; i < count; ++i) {
				const auto& value = (*array)[static_cast<std::uint32_t>(i)];
				if (!value.IsObject()) continue;
				const auto object = value.GetObject();
				if (!object || !object->IsValid()) continue;
				const auto handle = object->GetHandle();
				if (handle == policy->EmptyHandle() || !policy->HandleIsType(RE::FormType::ActorCharacter, handle)) continue;
				auto* actor = static_cast<RE::Actor*>(policy->GetObjectForHandle(RE::FormType::ActorCharacter, handle));
				const auto name = ReadActorName(actor);
				if (!name) continue;
				const bool nameMatches = freshMatch.Observe(actor, *name);
				if (actor != mapped || !nameMatches) continue;
				const auto formId = actor->GetFormID();
				if (formId == 0) return std::nullopt;
				matched = actor->GetHandle();
				matchedName = *name;
				matchedFormId = static_cast<std::uint32_t>(formId);
			}
			if (array->size() > dql::contract::kMaxArrayItems || !freshMatch.IsUniqueMappedActor() || !matched || !matchedName) return std::nullopt;
			target = { dql::companion::FormIdHex(matchedFormId), std::move(*matchedName) };
			return matched;
		}

		static dql::contract::Envelope CompanionUiRequest(const dql::contract::Envelope& source)
		{
			auto request = source;
			WipeEnvelopeText(request);
			request.payload = dql::contract::Json::object();
			return request;
		}

		void RespondCompanionState(const dql::contract::Envelope& request, std::string_view operationId,
			std::string_view state, const std::optional<dql::companion::ExpectedConfigIds>& expected,
			std::string_view phase)
		{
			dql::contract::Json data{
				{ "operationId", operationId }, { "state", state }
			};
			if (request.operation == "pcv.send.status") {
				const bool known = state != "unknown" && expected.has_value();
				data["expectedActiveConfigId"] = known && expected->active ? dql::contract::Json(*expected->active) : dql::contract::Json(nullptr);
				data["expectedPendingConfigId"] = known && expected->pending ? dql::contract::Json(*expected->pending) : dql::contract::Json(nullptr);
			}
			if (!phase.empty()) data["phase"] = phase.substr(0, 48);
			Respond(request, data);
		}

		bool HasCompanionOperationCapacity()
		{
			constexpr std::size_t kMaxTrackedOperations = 128;
			if (companionOperations_.size() < kMaxTrackedOperations) return true;
			const auto terminal = [](std::string_view state) {
				return state == "consumed" || state == "rejected" || state == "cancelled" || state == "expired";
			};
			const auto oldest = std::min_element(companionOperations_.begin(), companionOperations_.end(),
				[&](const auto& left, const auto& right) {
					const auto leftTerminal = terminal(left.second.state);
					const auto rightTerminal = terminal(right.second.state);
					if (leftTerminal != rightTerminal) return leftTerminal;
					return left.second.sequence < right.second.sequence;
				});
			if (oldest == companionOperations_.end() || !terminal(oldest->second.state)) return false;
			companionOperations_.erase(oldest);
			return true;
		}

		static std::int64_t CurrentUnixSeconds()
		{
			return std::chrono::duration_cast<std::chrono::seconds>(
				std::chrono::system_clock::now().time_since_epoch()).count();
		}

		bool SubmitCompanionHttp(CompanionHttpKind kind, const dql::contract::Envelope& source,
			std::string_view operationId, dql::contract::Json payload,
			std::optional<std::uint64_t> operationSequenceOverride = std::nullopt)
		{
			std::wstring endpointKey;
			std::wstring trustedHttpBase;
			if (!ConnectionDestination(endpointKey, trustedHttpBase) || !NativeDestinationMatches() ||
				pairToken_.empty() || !source.serverContext || source.serverContext->empty()) return false;
			static_cast<void>(endpointKey);
			const auto requestId = NewUuid();
			if (requestId.empty()) return false;
			const char* operation = kind == CompanionHttpKind::stage ? "pcv.companion.stage" :
				kind == CompanionHttpKind::status ? "pcv.companion.status" : "pcv.companion.cancel";
			dql::contract::Envelope serverRequest{
				.requestId = requestId, .operation = operation, .viewToken = source.viewToken,
				.nativeGeneration = source.nativeGeneration, .serverContext = source.serverContext,
				.payload = dql::contract::Json::object()
			};
			dql::contract::Json envelope{
				{ "version", 1 }, { "requestId", requestId }, { "operation", operation },
				{ "context", { { "viewToken", source.viewToken },
					{ "nativeGeneration", source.nativeGeneration }, { "serverContext", *source.serverContext } } },
				{ "payload", std::move(payload) }
			};
			std::string body = envelope.dump();
			WipeJsonString(envelope["payload"], "text");
			std::uint64_t operationSequence{};
			bool stageRefusalEligible{};
			if (operationSequenceOverride) {
				operationSequence = *operationSequenceOverride;
			} else if (const auto tracked = companionOperations_.find(std::string(operationId)); tracked != companionOperations_.end()) {
				operationSequence = tracked->second.sequence;
				stageRefusalEligible = kind == CompanionHttpKind::stage && tracked->second.stageRefusalEligible;
			}
			dql::http::HttpRequest httpRequest{
				.requestId = requestId, .viewToken = source.viewToken,
				.nativeGeneration = source.nativeGeneration, .operation = operation,
				.envelopeJson = std::move(body), .serverBase = serverBase_,
				.trustedHttpBase = trustedHttpBase, .bearerToken = pairToken_,
				.isWrite = kind != CompanionHttpKind::status
			};
			auto context = std::make_shared<CompanionHttpContext>(CompanionHttpContext{
				.kind = kind, .uiRequest = CompanionUiRequest(source), .serverRequest = std::move(serverRequest),
				.operationId = std::string(operationId), .operationSequence = operationSequence,
				.stageRefusalEligible = stageRefusalEligible
			});
			const auto submitted = transport_.Submit(std::move(httpRequest), [context](dql::http::HttpResult result) mutable {
				auto resultCopy = std::make_shared<dql::http::HttpResult>(std::move(result));
				if (!EnqueueMain([context, resultCopy]() mutable {
					Instance().OnCompanionHttpCompletion(*context, std::move(*resultCopy));
				})) {
					WipeString(resultCopy->body);
				}
			});
			return submitted.queued;
		}

		std::optional<dql::contract::Json> ReadCompanionData(const CompanionHttpContext& context,
			const dql::http::HttpResult& result, std::string& errorCode, bool& definitiveStageRefusal) const
		{
			definitiveStageRefusal = false;
			if (result.outcome != dql::http::Outcome::completed) {
				errorCode = "transport_uncertain";
				return std::nullopt;
			}
			auto parsed = dql::contract::ParseServerResponse(result.body, context.serverRequest);
			if (!parsed.value) {
				errorCode = "invalid_response";
				return std::nullopt;
			}
			definitiveStageRefusal = context.kind == CompanionHttpKind::stage &&
				dql::companion::IsDefinitiveStageRefusal(
					result.outcome == dql::http::Outcome::completed && result.errorCode == dql::http::ErrorCode::none,
					result.statusCode, parsed);
			auto response = std::move(*parsed.value);
			if (result.statusCode < 200 || result.statusCode >= 300 || !response["ok"].get<bool>()) {
				if (response.contains("data") && response["data"].is_object()) {
					WipeJsonString(response["data"], "token");
				}
				errorCode = response["ok"].get<bool>() ? "http_error" :
					response["error"]["code"].get<std::string>();
				return std::nullopt;
			}
			if (!response["data"].is_object()) {
				errorCode = "invalid_response";
				return std::nullopt;
			}
			auto data = std::move(response["data"]);
			if (context.kind != CompanionHttpKind::stage) WipeJsonString(data, "token");
			return data;
		}

		bool ResolveCurrentOperationActor(const CompanionOperation& operation, RE::Actor*& actor) const
		{
			actor = nullptr;
			if (!operation.target || !managedRosterReady_) return false;
			const auto found = managedActorKeys_.find(operation.actorKey);
			const auto label = managedActorLabels_.find(operation.actorKey);
			if (found == managedActorKeys_.end() || label == managedActorLabels_.end() ||
				!dql::companion::NamesMatchManagedActor(label->second, operation.target->name)) return false;
			auto expectedRef = operation.actorHandle.get();
			auto currentRef = found->second.get();
			auto* expectedActor = expectedRef.get();
			actor = currentRef.get();
			if (!actor || actor != expectedActor) return false;
			const auto name = ReadActorName(actor);
			const auto formId = actor->GetFormID();
			return name && dql::companion::NamesMatchManagedActor(*name, operation.target->name) && formId != 0 &&
				dql::companion::FormIdHex(static_cast<std::uint32_t>(formId)) == operation.target->formId;
		}

		bool MatchesCompanionOperationOrigin(const CompanionOperation& operation,
			const dql::contract::Envelope& request, std::string_view operationId) const
		{
			return operation.operationId == operationId && request.serverContext &&
				operation.viewToken == request.viewToken && operation.nativeGeneration == request.nativeGeneration &&
				operation.serverContext == *request.serverContext;
		}

		void BeginPcvSend(dql::contract::Envelope request)
		{
			EnvelopeTextWiper wipeRequestText(request);
			auto& payload = request.payload;
			const bool hasActive = payload.is_object() && payload.contains("expectedActiveConfigId");
			const bool hasPending = payload.is_object() && payload.contains("expectedPendingConfigId");
			if (!HasExactProperties(payload, { "operationId", "actorKey", "text", "expectedActiveConfigId", "expectedPendingConfigId" }) ||
				!payload["operationId"].is_string() || !payload["actorKey"].is_string() || !payload["text"].is_string() ||
				!hasActive || !hasPending || !(payload["expectedActiveConfigId"].is_null() || payload["expectedActiveConfigId"].is_string()) ||
				!(payload["expectedPendingConfigId"].is_null() || payload["expectedPendingConfigId"].is_string())) {
				RespondPreDispatchError(request, "invalid_request", "The PCV send request is invalid.");
				return;
			}
			const auto operationId = payload["operationId"].get<std::string>();
			const auto actorKey = payload["actorKey"].get<std::string>();
			std::string text = payload["text"].get<std::string>();
			StringWiper wipeText(text);
			dql::companion::ExpectedConfigIds expected{
				.active = payload["expectedActiveConfigId"].is_string() ?
					std::optional(payload["expectedActiveConfigId"].get<std::string>()) : std::nullopt,
				.pending = payload["expectedPendingConfigId"].is_string() ?
					std::optional(payload["expectedPendingConfigId"].get<std::string>()) : std::nullopt
			};
			if (!dql::policy::IsUuid(operationId) || !IsCanonicalNpcActorKey(actorKey) ||
				(expected.active && !dql::policy::IsUuid(*expected.active)) ||
				(expected.pending && !dql::policy::IsUuid(*expected.pending)) || !dql::policy::IsAllowedPlayerText(text)) {
				RespondPreDispatchError(request, "invalid_request", "The PCV send request is invalid.");
				return;
			}
			const bool stageRefusalEligible = companionOperationIdHighWater_.Observe(
				request.viewToken, request.requestId, operationId);
			if (const auto prior = companionOperations_.find(operationId); prior != companionOperations_.end()) {
				RespondCompanionState(request, operationId, prior->second.state, prior->second.expected, prior->second.phase);
				return;
			}
			if (!request.serverContext || !dql::policy::CanSendCompanionPcv(AccessState(), *request.serverContext)) {
				RespondPreDispatchError(request, "forbidden", "The current pairing cannot stage PCV input.");
				return;
			}
			if (!NativeDestinationMatches()) {
				RespondPreDispatchError(request, "unavailable", "The CHIM startup destination is missing, changed, or does not match this Department server.");
				return;
			}
			if (!managedRosterReady_ || !managedActorKeys_.contains(actorKey) || !managedActorLabels_.contains(actorKey)) {
				RespondPreDispatchError(request, "actor_unavailable", "The selected actor is no longer eligible. Refresh the cast and try again.");
				return;
			}
			if (!HasCompanionOperationCapacity()) {
				RespondPreDispatchError(request, "busy", "Too many unresolved PCV operations are being tracked.");
				return;
			}

			auto pending = std::make_shared<PendingCompanionStage>();
			pending->request = std::move(request);
			pending->operationId = operationId;
			pending->actorKey = actorKey;
			pending->expected = std::move(expected);
			pending->stageRefusalEligible = stageRefusalEligible;
			auto* vm = RE::SkyrimVM::GetSingleton();
			if (!vm || !vm->impl) {
				RespondPreDispatchError(pending->request, "unavailable", "The stock CHIM actor roster is unavailable.");
				return;
			}
			const auto generation = generation_;
			RE::BSTSmartPointer<RE::BSScript::IStackCallbackFunctor> callback{ new ActorArrayCallback(
				[pending, generation](RE::BSScript::Variable result) mutable {
					auto resultCopy = std::make_shared<RE::BSScript::Variable>(std::move(result));
					if (!EnqueueMain([pending, generation, resultCopy = std::move(resultCopy)]() mutable {
						auto& shell = Instance();
						if (generation != shell.generation_) return;
						shell.OnPcvFreshRoster(*pending, *resultCopy);
					})) {
						LogEvent("stock_roster", "main_queue_unavailable");
						// The result and text-bearing request are released after the VM task queue rejects this callback.
					}
				}) };
			const bool queued = vm->impl->DispatchStaticCall(RE::BSFixedString("AIAgentFunctions"),
				RE::BSFixedString("findAllNearbyAgents"), RE::MakeFunctionArguments(), callback);
			LogEvent("stock_roster", queued ? "papyrus_queued" : "papyrus_queue_rejected");
			if (!queued) RespondPreDispatchError(pending->request, "unavailable", "The stock CHIM actor roster could not be refreshed.");
		}

		void OnPcvFreshRoster(PendingCompanionStage& pending, const RE::BSScript::Variable& result)
		{
			if (!IsCurrentRequest(pending.request) || !pending.request.serverContext ||
				!dql::policy::CanSendCompanionPcv(AccessState(), *pending.request.serverContext)) return;
			dql::companion::TargetIdentity target;
			const auto actorHandle = ResolveFreshPcvActor(pending.actorKey, result, target);
			if (!actorHandle) {
				RespondPreDispatchError(pending.request, "actor_unavailable", "The selected actor is no longer eligible. Refresh the cast and try again.");
				return;
			}
			if (!NativeDestinationMatches()) {
				RespondPreDispatchError(pending.request, "unavailable", "The CHIM startup destination changed before staging.");
				return;
			}
			CompanionOperation operation{
				.operationId = pending.operationId, .state = "unknown", .phase = "stage_uncertain",
				.actorKey = pending.actorKey, .target = target, .expected = pending.expected,
				.actorHandle = *actorHandle, .viewToken = pending.request.viewToken,
				.nativeGeneration = pending.request.nativeGeneration,
				.serverContext = pending.request.serverContext.value_or(std::string{}),
				.sequence = ++companionSequenceCounter_,
				.stageRefusalEligible = pending.stageRefusalEligible
			};
			const auto [position, inserted] = companionOperations_.emplace(operation.operationId, std::move(operation));
			if (!inserted) {
				RespondCompanionState(pending.request, pending.operationId, position->second.state,
					position->second.expected, position->second.phase);
				return;
			}
			dql::contract::Json payload{
				{ "operationId", pending.operationId }, { "text", pending.request.payload["text"] },
				{ "target", { { "formId", target.formId }, { "name", target.name } } },
				{ "expectedActiveConfigId", pending.expected.active ? dql::contract::Json(*pending.expected.active) : dql::contract::Json(nullptr) },
				{ "expectedPendingConfigId", pending.expected.pending ? dql::contract::Json(*pending.expected.pending) : dql::contract::Json(nullptr) }
			};
			if (!SubmitCompanionHttp(CompanionHttpKind::stage, pending.request, pending.operationId, std::move(payload))) {
				companionOperations_.erase(pending.operationId);
				RespondPreDispatchError(pending.request, "busy", "The PCV stage request could not be queued.");
			} else if (auto submitted = companionOperations_.find(pending.operationId); submitted != companionOperations_.end()) {
				submitted->second.stageHttpSubmitted = true;
				submitted->second.phase = "stage_http_submitted";
			}
			WipeEnvelopeText(pending.request);
		}

		void BeginPcvSendStatus(const dql::contract::Envelope& request)
		{
			if (!HasExactProperties(request.payload, { "operationId" }) || !request.payload["operationId"].is_string()) {
				RespondError(request, "invalid_request", "The PCV send status request is invalid.");
				return;
			}
			const auto operationId = request.payload["operationId"].get<std::string>();
			if (!dql::policy::IsUuid(operationId)) {
				RespondError(request, "invalid_request", "The PCV send status request is invalid.");
				return;
			}
			if (const auto operation = companionOperations_.find(operationId); operation != companionOperations_.end() &&
				operation->second.state == "rejected" && (operation->second.phase == "stage_refused" ||
					operation->second.phase == "stage_stale_revision")) {
				if (request.serverContext && IsCurrentRequest(request) &&
					dql::policy::CanSendCompanionPcv(AccessState(), *request.serverContext)) {
					RespondCompanionState(request, operationId, "rejected", operation->second.expected, operation->second.phase);
				}
				return;
			}
			if (!SubmitCompanionHttp(CompanionHttpKind::status, request, operationId,
				{ { "operationId", operationId } })) {
				RespondCompanionState(request, operationId, "unknown", std::nullopt, "status_uncertain");
			}
		}

		void BeginCompanionCancel(const CompanionHttpContext& parent)
		{
			auto operation = companionOperations_.find(parent.operationId);
			const bool trackedAttempt = operation != companionOperations_.end() &&
				operation->second.sequence == parent.operationSequence &&
				MatchesCompanionOperationOrigin(operation->second, parent.uiRequest, parent.operationId);
			if (trackedAttempt) operation->second.phase = "cancel_uncertain";
			if (!SubmitCompanionHttp(CompanionHttpKind::cancel, parent.uiRequest, parent.operationId,
				{ { "operationId", parent.operationId } }, parent.operationSequence)) {
				if (trackedAttempt) {
					operation->second.state = "unknown";
					operation->second.phase = "cancel_uncertain";
					if (IsCurrentRequest(parent.uiRequest) && parent.uiRequest.serverContext &&
						dql::policy::CanSendCompanionPcv(AccessState(), *parent.uiRequest.serverContext)) {
						RespondCompanionState(parent.uiRequest, parent.operationId, "unknown", std::nullopt, "cancel_uncertain");
					}
				}
			}
		}

		void OnCompanionHttpCompletion(const CompanionHttpContext& context, dql::http::HttpResult result)
		{
			StringWiper wipeBody(result.body);
			bool canReportStatus{};
			if (context.kind != CompanionHttpKind::stage) {
				canReportStatus = IsCurrentRequest(context.uiRequest) && context.uiRequest.serverContext &&
					dql::policy::CanSendCompanionPcv(AccessState(), *context.uiRequest.serverContext);
				const auto operation = companionOperations_.find(context.operationId);
				if (context.operationSequence != 0) {
					if (operation == companionOperations_.end() || context.operationSequence != operation->second.sequence) return;
				} else if (operation != companionOperations_.end() || !canReportStatus) {
					return;
				}
				if (operation != companionOperations_.end() && operation->second.state == "rejected" &&
					(operation->second.phase == "stage_refused" || operation->second.phase == "stage_stale_revision")) {
					if (canReportStatus) {
						RespondCompanionState(context.uiRequest, context.operationId, "rejected",
							operation->second.expected, operation->second.phase);
					}
					return;
				}
			}
			std::string errorCode;
			bool definitiveStageRefusal{};
			auto data = ReadCompanionData(context, result, errorCode, definitiveStageRefusal);
			if (context.kind == CompanionHttpKind::stage) {
				const auto operation = companionOperations_.find(context.operationId);
				const bool trackedStageAttempt = operation != companionOperations_.end() &&
					context.operationSequence != 0 && operation->second.sequence == context.operationSequence &&
					operation->second.stageHttpSubmitted &&
					MatchesCompanionOperationOrigin(operation->second, context.uiRequest, context.operationId);
				if (operation != companionOperations_.end() && !trackedStageAttempt) {
					if (data) WipeJsonString(*data, "token");
					return;
				}
				if (trackedStageAttempt && data && dql::companion::IsValidStageData(*data, context.operationId)) {
					operation->second.stagePreparedOrTerminalObserved = true;
				}
				if (!data && definitiveStageRefusal && context.stageRefusalEligible && trackedStageAttempt &&
					operation->second.stageRefusalEligible && operation->second.stageHttpSubmitted &&
					operation->second.state == "unknown" && !operation->second.stagePreparedOrTerminalObserved &&
					!operation->second.papyrusInvocationStarted) {
					operation->second.state = "rejected";
					operation->second.phase = errorCode == "stale_revision" ? "stage_stale_revision" : "stage_refused";
					if (IsCurrentRequest(context.uiRequest) && context.uiRequest.serverContext &&
						dql::policy::CanSendCompanionPcv(AccessState(), *context.uiRequest.serverContext)) {
						RespondCompanionState(context.uiRequest, context.operationId, "rejected",
							operation->second.expected, operation->second.phase);
					}
					return;
				}
				if (!data || !dql::companion::IsFreshStageData(*data, context.operationId, CurrentUnixSeconds())) {
					if (data) WipeJsonString(*data, "token");
					if (trackedStageAttempt) {
						operation->second.state = "unknown";
						operation->second.phase = "stage_reconcile";
					}
					if (!SubmitCompanionHttp(CompanionHttpKind::status, context.uiRequest, context.operationId,
						{ { "operationId", context.operationId } }, context.operationSequence)) {
						if (IsCurrentRequest(context.uiRequest) && context.uiRequest.serverContext &&
							dql::policy::CanSendCompanionPcv(AccessState(), *context.uiRequest.serverContext)) {
							RespondCompanionState(context.uiRequest, context.operationId, "unknown", std::nullopt, "stage_uncertain");
						}
					}
					return;
				}
				auto token = data->at("token").get<std::string>();
				WipeJsonString(*data, "token");
				StringWiper wipeToken(token);
				if (operation == companionOperations_.end()) {
					BeginCompanionCancel(context);
					return;
				}
				operation->second.stagePreparedOrTerminalObserved = true;
				operation->second.state = "prepared";
				operation->second.expiresAt = data->at("expiresAt").get<std::int64_t>();
				operation->second.phase = "stage_prepared";
				RE::Actor* actor = nullptr;
				const bool current = IsCurrentRequest(context.uiRequest) && context.uiRequest.serverContext &&
					dql::policy::CanSendCompanionPcv(AccessState(), *context.uiRequest.serverContext) &&
					NativeDestinationMatches() && ResolveCurrentOperationActor(operation->second, actor) &&
					operation->second.expiresAt > CurrentUnixSeconds();
				if (!current) {
					BeginCompanionCancel(context);
					return;
				}
				dql::companion::DispatchGuard guard{
					.requestCurrent = true, .actorKeyMapped = true,
					.actorAlive = actor && !actor->IsDeleted() && !actor->IsDisabled() && !actor->IsDead(),
					.expectedName = operation->second.target->name,
					.expectedFormId = static_cast<std::uint32_t>(std::stoul(operation->second.target->formId, nullptr, 16)),
					.currentName = operation->second.target->name,
					.currentFormId = static_cast<std::uint32_t>(actor->GetFormID())
				};
				bool papyrusInvoked = false;
				const auto dispatch = dql::companion::DispatchStockPlayerInput(token, guard, actor,
					[&](std::string_view papyrusClass, std::string_view function, std::string_view message,
						std::string_view messageType, RE::Actor* targetActor) {
						auto* vm = RE::SkyrimVM::GetSingleton();
						if (!vm || !vm->impl || !targetActor || !NativeDestinationMatches()) return false;
						operation->second.papyrusInvocationStarted = true;
						operation->second.phase = "papyrus_submission_unknown";
						papyrusInvoked = true;
						RE::BSTSmartPointer<RE::BSScript::IStackCallbackFunctor> noCallback{};
						const std::string className(papyrusClass);
						const std::string functionName(function);
						const bool queued = vm->impl->DispatchStaticCall(RE::BSFixedString(className), RE::BSFixedString(functionName),
							RE::MakeFunctionArguments(RE::BSFixedString(message), RE::BSFixedString(messageType),
								static_cast<RE::Actor*>(targetActor)), noCallback);
						LogEvent("stock_papyrus_input", queued ? "queued" : "queue_rejected");
						return queued;
					});
				if (!papyrusInvoked) LogEvent("stock_papyrus_input", "not_attempted");
				else if (dispatch == dql::companion::DispatchResult::queueNotConfirmed)
					LogEvent("stock_papyrus_input", "queue_not_confirmed");
				if (!papyrusInvoked || dispatch == dql::companion::DispatchResult::notAttempted) {
					BeginCompanionCancel(context);
					return;
				}
				operation->second.phase = dispatch == dql::companion::DispatchResult::queueAccepted ?
					"papyrus_scheduled" : "papyrus_submission_unknown";
				RespondCompanionState(context.uiRequest, context.operationId, "prepared",
					operation->second.expected, operation->second.phase);
				return;
			}

			if (!data) {
				if (auto operation = companionOperations_.find(context.operationId); operation != companionOperations_.end()) {
					operation->second.state = "unknown";
					operation->second.phase = context.kind == CompanionHttpKind::cancel ? "cancel_uncertain" : "status_uncertain";
				}
				if (canReportStatus) {
					RespondCompanionState(context.uiRequest, context.operationId, "unknown", std::nullopt,
						context.kind == CompanionHttpKind::cancel ? "cancel_uncertain" : "status_uncertain");
				}
				return;
			}
			const auto operation = companionOperations_.find(context.operationId);
			const auto originalExpected = operation == companionOperations_.end() ?
				std::optional<dql::companion::ExpectedConfigIds>{} : std::optional(operation->second.expected);
			const auto originalTarget = operation == companionOperations_.end() ?
				std::optional<dql::companion::TargetIdentity>{} : operation->second.target;
			const auto projection = dql::companion::ProjectStatus(*data, context.operationId, originalExpected, originalTarget);
			if (!projection) {
				if (canReportStatus) {
					RespondCompanionState(context.uiRequest, context.operationId, "unknown", std::nullopt, "invalid_status");
				}
				return;
			}
			if (operation == companionOperations_.end() && projection->state != "unknown") {
				CompanionOperation recovered{
					.operationId = context.operationId, .state = projection->state, .phase = "native_history_missing",
					.target = projection->target, .expected = projection->expected,
					.viewToken = context.uiRequest.viewToken, .nativeGeneration = context.uiRequest.nativeGeneration,
					.serverContext = context.uiRequest.serverContext.value_or(std::string{}),
					.expiresAt = projection->expiresAt.value_or(0), .papyrusInvocationStarted = true,
					.sequence = ++companionSequenceCounter_,
					.stagePreparedOrTerminalObserved = projection->state != "unknown"
				};
				companionOperations_.emplace(context.operationId, std::move(recovered));
			}
			auto tracked = companionOperations_.find(context.operationId);
			if (tracked != companionOperations_.end() && projection->state != "unknown") {
				tracked->second.stagePreparedOrTerminalObserved = true;
			}
			if (projection->state == "prepared" && tracked != companionOperations_.end() &&
				!tracked->second.papyrusInvocationStarted) {
				tracked->second.state = "prepared";
				tracked->second.expiresAt = projection->expiresAt.value_or(0);
				BeginCompanionCancel(context);
				return;
			}
			if (tracked != companionOperations_.end()) {
				tracked->second.state = projection->state;
				tracked->second.phase = projection->state == "consumed" ? "server_consumed" :
					projection->state == "prepared" ? tracked->second.phase : projection->state;
			}
			if (canReportStatus) {
				RespondCompanionState(context.uiRequest, context.operationId, projection->state,
					projection->state == "unknown" ? std::nullopt : std::optional(projection->expected),
					projection->state == "unknown" ? "status_uncertain" :
						tracked == companionOperations_.end() ? "server_status" : tracked->second.phase);
			}
		}

		void HandleRequest(std::string raw)
		{
			StringWiper wipeRaw(raw);
			auto parsed = dql::contract::ParseRequest(raw);
			if (!parsed.envelope) {
				return;
			}
			auto request = std::move(*parsed.envelope);
			parsed.envelope.reset();
			if (!IsOwnViewValid() || request.viewToken != viewToken_ || request.nativeGeneration != std::to_string(generation_)) {
				return;
			}
			if (request.operation == "view.close") {
				Respond(request, dql::contract::Json{ { "closed", true } });
				CloseView(false);
				return;
			}
			if (request.operation == "bootstrap") {
				LogEvent("bootstrap", "request_received");
				ClearServerAccess();
				SubmitServerRequest(request, request.payload);
				return;
			}
			if (request.operation == "connection.begin") {
				HandleConnectionOperation(request, dql::connection::Action::begin);
				return;
			}
			if (request.operation == "connection.status") {
				HandleConnectionOperation(request, dql::connection::Action::status);
				return;
			}
			if (!request.serverContext || request.serverContext->empty() || *request.serverContext != serverContext_) {
				RespondPreDispatchError(request, serverAuthenticated_ ? "stale_context" : "unauthorized",
					"The Department authorization context is no longer current.");
				return;
			}
			if (!serverAuthenticated_) {
				RespondPreDispatchError(request, "unauthorized", "An authenticated Department pairing is required.");
				return;
			}
			if (request.operation == "correspondence.inventory.read") {
				if (!dql::policy::CanUseCorrespondence(AccessState(), *request.serverContext)) {
					RespondError(request, serverAccessCompose_ ? "unavailable" : "forbidden",
						"The current pairing cannot access correspondence inventory.");
					return;
				}
				try {
					Respond(request, BuildInventorySnapshot());
				} catch (const std::exception&) {
					RespondError(request, "unavailable", "The player inventory is unavailable.");
				}
				return;
			}
			if (request.operation == "correspondence.pending.read") {
				if (!dql::policy::CanUseCorrespondence(AccessState(), *request.serverContext)) {
					RespondPreDispatchError(request, serverAccessCompose_ ? "unavailable" : "forbidden",
						"The current pairing cannot read pending correspondence.");
					return;
				}
				SubmitServerRequest(request, request.payload);
				return;
			}
			if (request.operation == "correspondence.resume") {
				if (!dql::policy::CanUseCorrespondence(AccessState(), *request.serverContext)) {
					RespondPreDispatchError(request, serverAccessCompose_ ? "unavailable" : "forbidden",
						"The current pairing cannot resume correspondence.");
					return;
				}
				SubmitServerRequest(request, request.payload);
				return;
			}
			if (request.operation == "correspondence.receipt.check") {
				if (!dql::policy::CanUseCorrespondence(AccessState(), *request.serverContext)) {
					RespondPreDispatchError(request, serverAccessCompose_ ? "unavailable" : "forbidden",
						"The current pairing cannot check correspondence receipts.");
					return;
				}
				SubmitServerRequest(request, request.payload);
				return;
			}
			if (request.operation == "correspondence.compose") {
				if (!dql::policy::CanUseCorrespondence(AccessState(), *request.serverContext)) {
					RespondPreDispatchError(request, serverAccessCompose_ ? "unavailable" : "forbidden",
						"The current pairing cannot compose correspondence.");
					return;
				}
				auto prepared = PrepareComposePayload(request);
				if (!prepared.payload) {
					RespondPreDispatchError(request, prepared.errorCode, prepared.message);
				} else {
					SubmitServerRequest(request, std::move(*prepared.payload));
				}
				return;
			}
			if (request.operation.starts_with("brainwash.") && !dql::policy::CanUseBrainwash(AccessState(), *request.serverContext)) {
				RespondPreDispatchError(request, serverAccessBrainwash_ ? "unavailable" : "forbidden",
					"The current CHIM session does not allow Malpractice Makes Perfect authoring.");
				return;
			}
			const bool isPcvOperation = request.operation == "pcv.roster.read" || request.operation == "pcv.status.read" ||
				request.operation == "pcv.arm" || request.operation == "pcv.end" || request.operation == "pcv.send" ||
				request.operation == "pcv.send.status";
			if (isPcvOperation && (!serverAccessPcv_ || !serverCapabilityPcv_)) {
				RespondPreDispatchError(request, serverAccessPcv_ ? "unavailable" : "forbidden",
					"The current pairing or CHIM installation does not allow this PCV operation.");
				return;
			}
			if (request.operation == "pcv.send") {
				BeginPcvSend(std::move(request));
				return;
			}
			if (request.operation == "pcv.send.status") {
				BeginPcvSendStatus(request);
				return;
			}
			if (request.operation == "pcv.roster.read") {
				BeginManagedRoster(request);
				return;
			}
			SubmitServerRequest(request, request.payload);
		}

		void Respond(const dql::contract::Envelope& request, const dql::contract::Json& data)
		{
			if (!IsOwnViewValid() || request.viewToken != viewToken_) {
				return;
			}
			const auto raw = dql::contract::MakeResponse(request, data).dump();
			prisma_->InteropCall(view_, "departmentReceive", raw.c_str());
		}

		void RespondError(const dql::contract::Envelope& request, std::string_view code, std::string_view message,
			std::optional<bool> dispatched = std::nullopt)
		{
			LogEvent("native_error", SafeErrorCode(code));
			if (!IsOwnViewValid() || request.viewToken != viewToken_) {
				return;
			}
			const auto raw = dql::contract::MakeError(request, code, message, dispatched).dump();
			prisma_->InteropCall(view_, "departmentReceive", raw.c_str());
		}

		void RespondPreDispatchError(const dql::contract::Envelope& request, std::string_view code, std::string_view message)
		{
			LogEvent("native_pre_dispatch_error", SafeErrorCode(code));
			if (!IsOwnViewValid() || request.viewToken != viewToken_) {
				return;
			}
			const auto raw = dql::contract::MakePreDispatchError(request, code, message).dump();
			prisma_->InteropCall(view_, "departmentReceive", raw.c_str());
		}

		static bool SetOpenKeyCode(RE::StaticFunctionTag*, std::int32_t keyCode)
		{
			return Instance().SetOpenKey(keyCode);
		}

		static std::int32_t GetOpenKeyCode(RE::StaticFunctionTag*)
		{
			return Instance().openKeyCode_.load(std::memory_order_relaxed);
		}

		static void ToggleFromPapyrus(RE::StaticFunctionTag*)
		{
			EnqueueMain([] { Instance().ToggleView(); });
		}

		static bool RegisterPapyrus(RE::BSScript::IVirtualMachine* vm)
		{
			if (!vm) {
				LogEvent("papyrus_setup", "vm_unavailable");
				return false;
			}
			vm->RegisterFunction("SetOpenKeyCode", kPapyrusClass, SetOpenKeyCode);
			vm->RegisterFunction("GetOpenKeyCode", kPapyrusClass, GetOpenKeyCode);
			vm->RegisterFunction("ToggleView", kPapyrusClass, ToggleFromPapyrus);
			LogEvent("papyrus_setup", "functions_registered");
			return true;
		}

		PRISMA_UI_API::IVPrismaUI1* prisma_{ nullptr };
		dql::http::HttpTransport transport_;
		PrismaView view_{ 0 };
		std::uint64_t generation_{ 1 };
		std::uint64_t pairIdentity_{ 1 };
		std::atomic<std::int32_t> openKeyCode_{ -1 };
		std::atomic<bool> connectionRequestInFlight_{ false };
		std::string viewToken_;
		std::string serverContext_;
		std::string scopeToken_;
		std::string claimId_;
		std::string claimViewToken_;
		std::string claimGeneration_;
		std::wstring serverBase_;
		std::wstring pairToken_;
		std::wstring claimEndpointKey_;
		std::wstring stockIniCwd_;
		std::wstring stockIniPath_;
		std::string stockIniSnapshot_;
		std::unordered_map<std::string, CompanionOperation> companionOperations_;
		dql::companion::StageOperationIdHighWater companionOperationIdHighWater_;
		std::uint64_t companionSequenceCounter_{ 0 };
		bool stockIniCaptured_{ false };
		bool stockIniMissingAtStartup_{ false };
		bool stockIniPresentAtStartup_{ false };
		bool serverBaseFromStockIni_{ false };
		bool serverBaseFromDiscovery_{ false };
		bool serverAuthenticated_{ false };
		bool serverAccessPcv_{ false };
		bool serverAccessInspector_{ false };
		bool serverAccessCompose_{ false };
		bool serverAccessAuthorDetail_{ false };
		bool serverAccessBrainwash_{ false };
		bool serverCapabilityPcv_{ false };
		bool serverCapabilityMp_{ false };
		bool serverCapabilitySas_{ false };
		bool serverCapabilityCorrespondence_{ false };
		bool serverCapabilityBrainwash_{ false };
		bool pluginsLoaded_{ false };
		bool inputRegistered_{ false };
		bool creatingView_{ false };
		bool viewReadyToInitialize_{ false };
		dql::policy::ViewInitializeState<PrismaView> initializeState_;
		std::uint64_t inventoryRevisionCounter_{ 0 };
		std::string inventoryRevision_;
		std::unordered_map<std::string, InventorySelection> inventorySelections_;
		std::optional<dql::contract::Envelope> pendingRosterRequest_;
		dql::contract::Json pendingRosterPayload_{ dql::contract::Json::object() };
		std::unordered_map<std::string, RE::ActorHandle> managedRoster_;
		std::unordered_map<std::string, RE::ActorHandle> managedActorKeys_;
		std::unordered_map<std::string, std::string> managedActorLabels_;
		std::vector<std::string> managedRosterNames_;
		std::string nativeRosterRevision_;
		std::uint64_t nativeRosterRevisionCounter_{ 0 };
		bool managedRosterLimited_{ false };
		bool managedRosterReady_{ false };

		friend bool RegisterPapyrusFunctions(RE::BSScript::IVirtualMachine*);
		friend NativeShell& GetShell();
		friend void OnMessage(SKSE::MessagingInterface::Message*);
		friend void OnRevert(SKSE::SerializationInterface*);
		friend void RegisterForRevert();
	};

	NativeShell& GetShell()
	{
		return NativeShell::Instance();
	}

	bool RegisterPapyrusFunctions(RE::BSScript::IVirtualMachine* vm)
	{
		return NativeShell::RegisterPapyrus(vm);
	}

	void OnRevert(SKSE::SerializationInterface*)
	{
		NativeShell::EnqueueMain([] { GetShell().OnRevert(); });
	}

	void RegisterForRevert()
	{
		if (const auto* serialization = SKSE::GetSerializationInterface()) {
			serialization->SetRevertCallback(&OnRevert);
			LogEvent("serialization_setup", "revert_callback_registered");
		} else {
			LogEvent("serialization_setup", "interface_unavailable");
		}
	}

	void OnMessage(SKSE::MessagingInterface::Message* message)
	{
		if (!message) {
			return;
		}
		switch (message->type) {
		case SKSE::MessagingInterface::kPostLoad:
			LogEvent("post_load_schedule", NativeShell::EnqueueMain([] { GetShell().OnPostLoad(); }) ? "queued" : "queue_unavailable");
			break;
		case SKSE::MessagingInterface::kPreLoadGame:
			LogEvent("pre_load_schedule", NativeShell::EnqueueMain([] { GetShell().OnPreLoadGame(); }) ? "queued" : "queue_unavailable");
			break;
		case SKSE::MessagingInterface::kNewGame:
			LogEvent("new_game_schedule", NativeShell::EnqueueMain([] { GetShell().OnNewGame(); }) ? "queued" : "queue_unavailable");
			break;
		default:
			break;
		}
	}
}

extern "C" __declspec(dllexport) bool DQL_ValidateBootstrapResponse(
	const char* requestBody, std::size_t requestBytes,
	const char* responseBody, std::size_t responseBytes) noexcept
{
	if (!requestBody || !responseBody || requestBytes == 0 || responseBytes == 0 ||
		requestBytes > dql::contract::kMaxEnvelopeBytes || responseBytes > dql::contract::kMaxEnvelopeBytes) {
		return false;
	}
	try {
		const auto request = dql::contract::ParseRequest(std::string_view(requestBody, requestBytes));
		if (!request.envelope || request.envelope->operation != "bootstrap") return false;
		const auto response = dql::contract::ParseServerResponse(
			std::string_view(responseBody, responseBytes), *request.envelope);
		return response.value && IsBootstrapData(*request.envelope, *response.value);
	} catch (...) {
		return false;
	}
}

SKSEPluginInfo(.Version = "0.1.24.0"_v,
	.Name = "WorldOfDramaLlama")

SKSEPluginLoad(const SKSE::LoadInterface* skse)
{
	if (!skse) {
		LogEvent("startup", "load_interface_missing");
		return false;
	}
	SKSE::Init(skse);
	InitializeNativeLogger();
	LogEvent("startup", "skse_initialized");
	LogEvent("startup", "version_0_1_24_0");
	const auto* messaging = SKSE::GetMessagingInterface();
	const auto* papyrus = SKSE::GetPapyrusInterface();
	if (!messaging || !papyrus) {
		LogEvent("startup", "required_interface_unavailable");
		return false;
	}
	if (!messaging->RegisterListener(&OnMessage)) {
		LogEvent("message_listener", "registration_rejected");
		return false;
	}
	LogEvent("message_listener", "registered");
	if (!papyrus->Register(&RegisterPapyrusFunctions)) {
		LogEvent("papyrus_setup", "registration_rejected");
		return false;
	}
	LogEvent("papyrus_setup", "registration_scheduled");
	RegisterForRevert();
	LogEvent("startup", "loaded");
	return true;
}
